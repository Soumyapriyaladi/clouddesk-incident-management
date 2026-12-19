
const mongoose = require('mongoose');
const activitySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: [
        'CREATED',
        'UPDATED',
        'ASSIGNED',
        'REASSIGNED',
        'STATUS_CHANGED',
        'RESOLVED',
        'CLOSED',
        'COMMENT_ADDED'
      ],
      required: true
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  }
);

const commentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    body: {
      type: String,
      required: [true, 'Comment cannot be empty'],
      trim: true,
      minlength: 1,
      maxlength: 2000
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: 5,
      maxlength: 150
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 5000
    },

    category: {
      type: String,
      enum: [
        'Hardware',
        'Software',
        'Network',
        'Security',
        'Access',
        'Other'
      ],
      required: true
    },

    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium'
    },

    status: {
      type: String,
      enum: [
        'Open',
        'Assigned',
        'In Progress',
        'Resolved',
        'Closed'
      ],
      default: 'Open'
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ''
    },

    resolvedAt: {
      type: Date,
      default: null
    },

    closedAt: {
  type: Date,
  default: null
},

timeline: {
  type: [activitySchema],
  default: []
},

comments: {
  type: [commentSchema],
  default: []
}
  },
  {
    timestamps: true,
optimisticConcurrency: true
  }
);

// Indexes for efficient incident queries
incidentSchema.index({ createdBy: 1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ status: 1, priority: 1 });
incidentSchema.index({ category: 1 });
incidentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
