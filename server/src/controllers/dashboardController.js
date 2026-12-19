const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { computeSLA } = require('../utils/sla');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const filter = {};

    // Role-based dashboard visibility
    if (req.user.role === 'employee') {
      filter.createdBy = userId;
    } else if (req.user.role === 'agent') {
      filter.$or = [
        { createdBy: userId },
        { assignedTo: userId }
      ];
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: { message: 'Access denied' }
      });
    }

    const [
      total,
      statusResults,
      priorityResults,
      categoryResults,
      recentIncidentsRaw,
      slaSourceIncidents
    ] = await Promise.all([
      Incident.countDocuments(filter),

      Incident.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),

      Incident.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$priority',
            count: { $sum: 1 }
          }
        }
      ]),

      Incident.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 }
          }
        }
      ]),

      Incident.find(filter)
        .select('title status priority category createdAt resolvedAt closedAt updatedAt createdBy assignedTo')
        .populate('createdBy', 'name email role')
        .populate('assignedTo', 'name email role')
        .sort({ createdAt: -1, _id: -1 })
        .limit(5),

      Incident.find(filter)
        .select('priority status createdAt resolvedAt closedAt updatedAt assignedTo createdBy')
        .lean()
    ]);

    const recentIncidents = recentIncidentsRaw.map((doc) => {
      const obj = doc.toObject();
      obj.sla = computeSLA(obj);
      return obj;
    });

    // Compute real SLA metrics across all accessible incidents
    const now = new Date();
    const sla = {
      onTrack: 0,
      atRisk: 0,
      breached: 0,
      met: 0,
      breachedActive: 0,
      breachedCompleted: 0,
      complianceRate: 100
    };

    slaSourceIncidents.forEach((inc) => {
      const info = computeSLA(inc, now);
      if (info.isCompleted) {
        if (info.isBreached) {
          sla.breached += 1;
          sla.breachedCompleted += 1;
        } else {
          sla.met += 1;
        }
      } else if (info.status === 'Breached') {
        sla.breached += 1;
        sla.breachedActive += 1;
      } else if (info.status === 'At Risk') {
        sla.atRisk += 1;
      } else {
        sla.onTrack += 1;
      }
    });

    sla.complianceRate = slaSourceIncidents.length
      ? Number((((slaSourceIncidents.length - sla.breached) / slaSourceIncidents.length) * 100).toFixed(1))
      : 100;

    // Role-specific summary metrics using real DB counts
    const roleSummary = {};
    if (req.user.role === 'admin') {
      const [totalUsers, totalAgents, unassigned] = await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ role: 'agent' }),
        Incident.countDocuments({ assignedTo: null, status: 'Open' })
      ]);
      roleSummary.totalUsers = totalUsers;
      roleSummary.totalAgents = totalAgents;
      roleSummary.unassigned = unassigned;
    } else if (req.user.role === 'agent') {
      roleSummary.assignedToMe = slaSourceIncidents.filter(
        (inc) => String(inc.assignedTo) === String(userId)
      ).length;
      roleSummary.activeAssigned = slaSourceIncidents.filter(
        (inc) =>
          String(inc.assignedTo) === String(userId) &&
          ['Assigned', 'In Progress'].includes(inc.status)
      ).length;
      roleSummary.reportedByMe = slaSourceIncidents.filter(
        (inc) => String(inc.createdBy) === String(userId)
      ).length;
    } else {
      roleSummary.myOpen = slaSourceIncidents.filter((inc) => inc.status === 'Open').length;
      roleSummary.myInProgress = slaSourceIncidents.filter((inc) =>
        ['Assigned', 'In Progress'].includes(inc.status)
      ).length;
      roleSummary.myResolved = slaSourceIncidents.filter((inc) =>
        ['Resolved', 'Closed'].includes(inc.status)
      ).length;
    }

    const byStatus = {
      Open: 0,
      Assigned: 0,
      'In Progress': 0,
      Resolved: 0,
      Closed: 0
    };

    const byPriority = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0
    };

    const byCategory = {
      Hardware: 0,
      Software: 0,
      Network: 0,
      Security: 0,
      Access: 0,
      Other: 0
    };

    statusResults.forEach(item => {
      byStatus[item._id] = item.count;
    });

    priorityResults.forEach(item => {
      byPriority[item._id] = item.count;
    });

    categoryResults.forEach(item => {
      byCategory[item._id] = item.count;
    });

    const active =
      byStatus.Open +
      byStatus.Assigned +
      byStatus['In Progress'];

    const completed =
      byStatus.Resolved + byStatus.Closed;

    const resolutionRate = total
      ? Number(((completed / total) * 100).toFixed(2))
      : 0;

    return res.status(200).json({
      message: 'Dashboard statistics retrieved successfully',
      stats: {
        total,
        active,
        completed,
        resolutionRate,
        byStatus,
        byPriority,
        byCategory,
        sla,
        roleSummary
      },
      recentIncidents
    });

  } catch (err) {
    next(err);
  }
};