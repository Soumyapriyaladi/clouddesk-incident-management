
const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { computeSLA } = require('../utils/sla');

// Helper: Populate incident user references consistently
const populateIncident = async (incident) => {
  await incident.populate([
    { path: 'createdBy', select: 'name email role' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'timeline.performedBy', select: 'name email role' },
    { path: 'comments.author', select: 'name email role' }
  ]);
  return incident;
};

// Helper: Attach computed SLA metadata without altering stored document
const serializeIncident = (incident) => {
  const obj = typeof incident.toObject === 'function'
    ? incident.toObject()
    : { ...incident };
  obj.sla = computeSLA(obj);
  return obj;
};
// Helper: Create activity timeline entry
const createActivity = (
  userId,
  action,
  message,
  previousValue = null,
  newValue = null
) => {
  return {
    action,
    performedBy: userId,
    message,
    previousValue,
    newValue,
    createdAt: new Date()
  };
};

// Helper: Send error response
const sendError = (res, status, message) => {
  return res.status(status).json({
    error: { message }
  });
};
const handleIncidentError = (err, res, next) => {
  if (err.name === 'VersionError') {
    return sendError(
      res,
      409,
      'Incident was modified by another user. Please refresh and try again.'
    );
  }

  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message;
    return sendError(res, 400, firstMsg || 'Invalid incident details');
  }

  return next(err);
};

// Helper: Check incident visibility (handles populated or raw ObjectId refs)
const getRefId = (ref) => (ref && ref._id ? ref._id : ref);

const canView = (incident, user) => {
  return (
    user.role === 'admin' ||
    String(getRefId(incident.createdBy)) === String(user.id) ||
    (
      user.role === 'agent' &&
      String(getRefId(incident.assignedTo)) === String(user.id)
    )
  );
};

// Helper: Validate MongoDB ID
const validId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

// ==========================================
// 1. CREATE INCIDENT
// POST /api/incidents
// ==========================================

exports.createIncident = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      priority = 'Medium'
    } = req.body || {};

    if (
      typeof title !== 'string' ||
      typeof description !== 'string' ||
      typeof category !== 'string' ||
      typeof priority !== 'string'
    ) {
      return sendError(res, 400, 'Invalid incident details');
    }

    const incident = await Incident.create({
      title,
      description,
      category,
      priority,
      status: 'Open',
      createdBy: req.user.id,
      assignedTo: null,
timeline: [
  createActivity(
    req.user.id,
    'CREATED',
    'Incident created',
    null,
    'Open'
  )
]
    });

    await populateIncident(incident);

    res.status(201).json({
      message: 'Incident created successfully',
      incident: serializeIncident(incident)
    });

  } catch (err) {
  return handleIncidentError(err, res, next);
}
};

// ==========================================
// 2. GET ALL ACCESSIBLE INCIDENTS
// GET /api/incidents
// ==========================================

exports.getIncidents = async (req, res, next) => {
  try {
    const filter = {};

    if (req.user.role === 'employee') {
      filter.createdBy = req.user.id;
    } else if (req.user.role === 'agent') {
      filter.$or = [
        { createdBy: req.user.id },
        { assignedTo: req.user.id }
      ];
    } else if (req.user.role !== 'admin') {
      return sendError(res, 403, 'Access denied');
    }

    // Optional search keyword - case-insensitive partial matching on title and description
    if (req.query.search !== undefined) {
      const searchTerm = req.query.search;

      // Validate that search is a string
      if (typeof searchTerm !== 'string') {
        return sendError(res, 400, 'Search parameter must be a string');
      }

      // Trim whitespace and limit to 100 characters
      const trimmedSearch = searchTerm.trim();

      // Empty search string returns normal filtered results
      if (trimmedSearch) {
        // Limit search keyword to 100 characters
        if (trimmedSearch.length > 100) {
          return sendError(res, 400, 'Search keyword exceeds maximum length of 100 characters');
        }

        // Escape regex special characters to prevent unsafe regex input
        const escapedSearch = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        // Create regex for case-insensitive partial matching
        const searchRegex = new RegExp(escapedSearch, 'i');

        // Search conditions for title and description
        const searchConditions = {
          $or: [
            { title: searchRegex },
            { description: searchRegex }
          ]
        };

        // Combine search conditions with existing role-based filter using $and
        if (Object.keys(filter).length > 0) {
          const roleFilter = { ...filter };
          filter.$and = [roleFilter, searchConditions];
          // Clear old filter properties
          for (const key of Object.keys(roleFilter)) {
            delete filter[key];
          }
        } else {
          // Admin - no role filter, just apply search
          Object.assign(filter, searchConditions);
        }
      }
    }

    // Optional status filter
    const statuses = [
      'Open',
      'Assigned',
      'In Progress',
      'Resolved',
      'Closed'
    ];

    if (req.query.status !== undefined) {
      if (!statuses.includes(req.query.status)) {
        return sendError(res, 400, 'Invalid status');
      }

      filter.status = req.query.status;
    }

    // Optional priority filter
    const priorities = [
      'Low', 'Medium', 'High', 'Critical'
    ];

    if (req.query.priority !== undefined) {
      if (!priorities.includes(req.query.priority)) {
        return sendError(res, 400, 'Invalid priority');
      }

      filter.priority = req.query.priority;
    }

    // Optional category filter
    const categories = [
      'Hardware', 'Software', 'Network', 'Security', 'Access', 'Other'
    ];

    if (req.query.category !== undefined) {
      if (!categories.includes(req.query.category)) {
        return sendError(res, 400, 'Invalid category');
      }

      filter.category = req.query.category;
    }

    // Pagination
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      page > 10000 ||
      limit < 1 ||
      limit > 100
    ) {
      return sendError(res, 400, 'Invalid pagination');
    }

    const incidents = await Incident.find(filter)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Incident.countDocuments(filter);

    const serialized = incidents.map(serializeIncident);

    res.status(200).json({
      message: 'Incidents retrieved successfully',
      count: serialized.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      incidents: serialized
    });

  } catch (err) {
    next(err);
  }
};

// ==========================================
// 3. GET SINGLE INCIDENT
// GET /api/incidents/:id
// ==========================================

exports.getIncidentById = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return sendError(res, 400, 'Invalid incident ID');
    }

    const incident = await Incident.findById(req.params.id);

    if (!incident || !canView(incident, req.user)) {
      return sendError(res, 404, 'Incident not found');
    }

    await populateIncident(incident);

    res.status(200).json({
      message: 'Incident retrieved successfully',
      incident: serializeIncident(incident)
    });

  } catch (err) {
    next(err);
  }
};

// ==========================================
// 4. UPDATE INCIDENT DETAILS
// PATCH /api/incidents/:id
// ==========================================

exports.updateIncident = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return sendError(res, 400, 'Invalid incident ID');
    }

    const incident = await Incident.findById(req.params.id);

    if (!incident || !canView(incident, req.user)) {
      return sendError(res, 404, 'Incident not found');
    }

    const isOwner =
      String(incident.createdBy) === String(req.user.id);

    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && (!isOwner || incident.status !== 'Open')) {
      return sendError(
        res,
        403,
        'You cannot edit this incident'
      );
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'priority'
    ];

    const body = req.body || {};
    const fields = Object.keys(body);

    if (
      fields.length === 0 ||
      fields.some(field => !allowedFields.includes(field))
    ) {
      return sendError(res, 400, 'Invalid update fields');
    }

    const previousValues = {};
const newValues = {};

for (const field of fields) {
  if (typeof body[field] !== 'string') {
    return sendError(res, 400, `Invalid ${field}`);
  }

  const oldValue = incident[field];
  incident[field] = body[field];

  if (oldValue !== incident[field]) {
    previousValues[field] = oldValue;
    newValues[field] = incident[field];
  }
}

if (Object.keys(newValues).length > 0) {
  incident.timeline.push(
    createActivity(
      req.user.id,
      'UPDATED',
      'Incident details updated',
      previousValues,
      newValues
    )
  );
}

    await incident.save();
    await populateIncident(incident);

    res.status(200).json({
      message: 'Incident updated successfully',
      incident: serializeIncident(incident)
    });

  } catch (err) {
  return handleIncidentError(err, res, next);
}
};

// ==========================================
// 5. ASSIGN INCIDENT
// PATCH /api/incidents/:id/assign
// Admin only
// ==========================================

exports.assignIncident = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return sendError(res, 403, 'Only admins can assign incidents');
    }

    const { agentId } = req.body || {};

    if (!validId(req.params.id) || !validId(agentId)) {
      return sendError(res, 400, 'Invalid incident or agent ID');
    }

    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return sendError(res, 404, 'Incident not found');
    }

    if (!['Open', 'Assigned', 'In Progress'].includes(incident.status)) {
      return sendError(
        res,
        400,
        'Incident cannot be assigned in its current status'
      );
    }

    const agent = await User.findOne({
      _id: agentId,
      role: 'agent'
    });

    if (!agent) {
      return sendError(res, 404, 'Support agent not found');
    }

    const previousAgent = incident.assignedTo;
const previousStatus = incident.status;
const nextStatus = previousStatus === 'In Progress' ? 'In Progress' : 'Assigned';

incident.assignedTo = agent._id;
incident.status = nextStatus;

if (
  String(previousAgent) !== String(agent._id) ||
  previousStatus !== nextStatus
) {
  let prevAgentName = null;
  if (previousAgent) {
    const prevUser = await User.findById(previousAgent).select('name');
    prevAgentName = prevUser?.name || 'previous agent';
  }

  incident.timeline.push(
    createActivity(
      req.user.id,
      previousAgent ? 'REASSIGNED' : 'ASSIGNED',
      previousAgent
        ? `Incident reassigned from ${prevAgentName} to ${agent.name}`
        : `Incident assigned to ${agent.name}`,
      {
        assignedTo: prevAgentName || previousAgent,
        status: previousStatus
      },
      {
        assignedTo: agent.name,
        status: nextStatus
      }
    )
  );
}

    await incident.save();
    await populateIncident(incident);

    res.status(200).json({
      message: previousAgent ? 'Incident reassigned successfully' : 'Incident assigned successfully',
      incident: serializeIncident(incident)
    });

  } catch (err) {
  return handleIncidentError(err, res, next);
}
};

// ==========================================
// 6. UPDATE INCIDENT STATUS
// PATCH /api/incidents/:id/status
// ==========================================

exports.updateStatus = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return sendError(res, 400, 'Invalid incident ID');
    }

    const { status, resolutionNotes } = req.body || {};

    const incident = await Incident.findById(req.params.id);

    if (!incident || !canView(incident, req.user)) {
      return sendError(res, 404, 'Incident not found');
    }

    const isAdmin = req.user.role === 'admin';

    const isAssignedAgent =
      req.user.role === 'agent' &&
      String(incident.assignedTo) === String(req.user.id);

    if (!isAdmin && !isAssignedAgent) {
      return sendError(res, 403, 'Access denied');
    }

    // Allowed lifecycle transitions
    const transitions = {
      Open: [],
      Assigned: ['In Progress'],
      'In Progress': ['Resolved'],
      Resolved: ['Closed'],
      Closed: []
    };

    if (!transitions[incident.status]?.includes(status)) {
      return sendError(res, 400, 'Invalid status transition');
    }

    // Only admins can close incidents
    if (status === 'Closed' && !isAdmin) {
      return sendError(res, 403, 'Only admins can close incidents');
    }

    // Resolution requires notes
    if (status === 'Resolved') {
      if (
        typeof resolutionNotes !== 'string' ||
        !resolutionNotes.trim()
      ) {
        return sendError(res, 400, 'Resolution notes are required');
      }

      incident.resolutionNotes = resolutionNotes.trim();
      incident.resolvedAt = new Date();
    }

    if (status === 'Closed') {
      incident.closedAt = new Date();
    }

    const previousStatus = incident.status;

incident.status = status;

let action = 'STATUS_CHANGED';
let message = `Status changed to ${status}`;

if (status === 'Resolved') {
  action = 'RESOLVED';
  message = 'Incident resolved';
}

if (status === 'Closed') {
  action = 'CLOSED';
  message = 'Incident closed';
}

incident.timeline.push(
  createActivity(
    req.user.id,
    action,
    message,
    previousStatus,
    status
  )
);

    await incident.save();
    await populateIncident(incident);

    res.status(200).json({
      message: 'Incident status updated successfully',
      incident: serializeIncident(incident)
    });

  } catch (err) {
  return handleIncidentError(err, res, next);
}
};

// ==========================================
// 7. ADD COMMENT TO INCIDENT
// POST /api/incidents/:id/comments
// ==========================================

exports.addComment = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return sendError(res, 400, 'Invalid incident ID');
    }

    const { body } = req.body || {};

    if (typeof body !== 'string') {
      return sendError(res, 400, 'Comment text is required');
    }

    const cleanBody = body.trim();

    if (!cleanBody) {
      return sendError(res, 400, 'Comment cannot be empty');
    }

    if (cleanBody.length > 2000) {
      return sendError(res, 400, 'Comment must not exceed 2000 characters');
    }

    const incident = await Incident.findById(req.params.id);

    if (!incident || !canView(incident, req.user)) {
      return sendError(res, 404, 'Incident not found');
    }

    incident.comments.push({
      author: req.user.id,
      body: cleanBody,
      createdAt: new Date()
    });

    incident.timeline.push(
      createActivity(
        req.user.id,
        'COMMENT_ADDED',
        `${req.user.name} added a comment`
      )
    );

    await incident.save();
    await populateIncident(incident);

    res.status(201).json({
      message: 'Comment added successfully',
      incident: serializeIncident(incident)
    });

  } catch (err) {
    return handleIncidentError(err, res, next);
  }
};

// ==========================================
// 8. DELETE INCIDENT
// DELETE /api/incidents/:id
// Admin only
// ==========================================

exports.deleteIncident = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return sendError(res, 403, 'Only admins can delete incidents');
    }

    if (!validId(req.params.id)) {
      return sendError(res, 400, 'Invalid incident ID');
    }

    const incident = await Incident.findByIdAndDelete(req.params.id);

    if (!incident) {
      return sendError(res, 404, 'Incident not found');
    }

    res.status(200).json({
      message: 'Incident deleted successfully'
    });

  } catch (err) {
    next(err);
  }
};
