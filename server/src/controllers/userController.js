const mongoose = require('mongoose');
const User = require('../models/User');
const Incident = require('../models/Incident');

// Get all users - Admin only
exports.getUsers = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.role !== undefined) {
      const roles = ['employee', 'agent', 'admin'];

      if (!roles.includes(req.query.role)) {
        return res.status(400).json({
          error: { message: 'Invalid role' }
        });
      }

      filter.role = req.query.role;
    }

    if (req.query.search !== undefined && typeof req.query.search === 'string') {
      const trimmed = req.query.search.trim();
      if (trimmed) {
        if (trimmed.length > 100) {
          return res.status(400).json({
            error: { message: 'Search keyword exceeds maximum length of 100 characters' }
          });
        }
        const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        filter.$or = [{ name: regex }, { email: regex }];
      }
    }

    const [users, createdAgg, assignedAgg, activeAssignedAgg] = await Promise.all([
      User.find(filter)
        .select('name email role createdAt updatedAt')
        .sort({ createdAt: -1 })
        .lean(),
      Incident.aggregate([
        { $group: { _id: '$createdBy', count: { $sum: 1 } } }
      ]),
      Incident.aggregate([
        { $match: { assignedTo: { $ne: null } } },
        { $group: { _id: '$assignedTo', count: { $sum: 1 } } }
      ]),
      Incident.aggregate([
        {
          $match: {
            assignedTo: { $ne: null },
            status: { $in: ['Open', 'Assigned', 'In Progress'] }
          }
        },
        { $group: { _id: '$assignedTo', count: { $sum: 1 } } }
      ])
    ]);

    const toMap = (arr) => {
      const m = {};
      arr.forEach((item) => {
        if (item._id) m[String(item._id)] = item.count;
      });
      return m;
    };

    const createdMap = toMap(createdAgg);
    const assignedMap = toMap(assignedAgg);
    const activeAssignedMap = toMap(activeAssignedAgg);

    const enrichedUsers = users.map((u) => ({
      ...u,
      createdCount: createdMap[String(u._id)] || 0,
      assignedCount: assignedMap[String(u._id)] || 0,
      activeAssignedCount: activeAssignedMap[String(u._id)] || 0
    }));

    return res.status(200).json({
      message: 'Users retrieved successfully',
      count: enrichedUsers.length,
      users: enrichedUsers
    });

  } catch (err) {
    next(err);
  }
};

// Get all support agents - Admin only
exports.getAgents = async (req, res, next) => {
  try {
    const agents = await User.find({ role: 'agent' })
      .select('name email role')
      .sort({ name: 1 });

    return res.status(200).json({
      message: 'Agents retrieved successfully',
      count: agents.length,
      agents
    });

  } catch (err) {
    next(err);
  }
};

// Update user role - Admin only
exports.updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body || {};

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        error: { message: 'Invalid user ID' }
      });
    }

    if (!['employee', 'agent'].includes(role)) {
      return res.status(400).json({
        error: { message: 'Role must be employee or agent' }
      });
    }

    if (String(id) === String(req.user.id)) {
      return res.status(400).json({
        error: { message: 'You cannot change your own role' }
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        error: { message: 'User not found' }
      });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        error: { message: 'Admin roles cannot be modified' }
      });
    }

    // Prevent demoting agents who still have active assigned incidents
    if (user.role === 'agent' && role === 'employee') {
      const activeAssigned = await Incident.countDocuments({
        assignedTo: user._id,
        status: { $in: ['Open', 'Assigned', 'In Progress'] }
      });

      if (activeAssigned > 0) {
        return res.status(409).json({
          error: {
            message: `Cannot change role while agent has ${activeAssigned} active assigned incident${activeAssigned > 1 ? 's' : ''}. Reassign them first.`
          }
        });
      }
    }

    user.role = role;
    await user.save();

    return res.status(200).json({
      message: 'User role updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    next(err);
  }
};