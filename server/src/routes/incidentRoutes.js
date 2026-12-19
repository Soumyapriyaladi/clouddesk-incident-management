
const express = require('express');

const router = express.Router();

const {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  assignIncident,
  updateStatus,
  addComment,
  deleteIncident
} = require('../controllers/incidentController');

const {
  protect,
  restrictTo
} = require('../middleware/authMiddleware');

// All incident routes require authentication
router.use(protect);

// Create a new incident
router.post(
  '/',
  restrictTo('employee', 'agent', 'admin'),
  createIncident
);

// Retrieve accessible incidents
router.get(
  '/',
  restrictTo('employee', 'agent', 'admin'),
  getIncidents
);

// Retrieve a specific incident
router.get(
  '/:id',
  restrictTo('employee', 'agent', 'admin'),
  getIncidentById
);

// Update incident details
router.patch(
  '/:id',
  restrictTo('employee', 'agent', 'admin'),
  updateIncident
);

// Assign an incident to an agent
router.patch(
  '/:id/assign',
  restrictTo('admin'),
  assignIncident
);

// Update incident status
router.patch(
  '/:id/status',
  restrictTo('agent', 'admin'),
  updateStatus
);

// Add a comment to an incident
router.post(
  '/:id/comments',
  restrictTo('employee', 'agent', 'admin'),
  addComment
);

// Delete an incident
router.delete(
  '/:id',
  restrictTo('admin'),
  deleteIncident
);

module.exports = router;
