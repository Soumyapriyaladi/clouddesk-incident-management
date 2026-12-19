import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  UserPlus,
  PlayCircle,
  CheckCircle2,
  Lock,
  Trash2,
  Clock,
  MessageSquare,
  Send,
  Activity,
  FileText,
  UserCheck,
  AlertCircle,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  badgeClass,
  formatDateTime,
  formatRelativeTime,
  getEntityId,
  getInitials,
  shortId
} from '../utils/formatters';
import { getSlaBadgeClass, getSlaLabel } from '../utils/sla';
import '../IncidentDetails.css';

const LIFECYCLE_STEPS = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const CATEGORIES = ['Hardware', 'Software', 'Network', 'Security', 'Access', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

function formatActivityChange(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => {
        const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
        return `${label}: ${v}`;
      })
      .join(' · ');
  }
  return String(value);
}

function getActionLabel(action) {
  const map = {
    CREATED: 'Created',
    UPDATED: 'Updated',
    ASSIGNED: 'Assigned',
    REASSIGNED: 'Reassigned',
    STATUS_CHANGED: 'Status Changed',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    COMMENT_ADDED: 'Comment'
  };
  return map[action] || action;
}

export default function IncidentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Admin agent assignment state
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'Medium'
  });
  const [editErrors, setEditErrors] = useState({});

  // Resolution modal state
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolveError, setResolveError] = useState('');

  // Confirmation modals
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Comment state
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const isAdmin = user?.role === 'admin';

  const fetchIncident = useCallback(async () => {
    if (!id) {
      setLoading(false);
      setError('Missing incident ID');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const { data } = await api.get(`/incidents/${id}`);
      setIncident(data.incident);
      setSelectedAgentId(getEntityId(data.incident?.assignedTo));
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Unable to load incident details.'
      );
      setIncident(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;

    if (!id) {
      Promise.resolve().then(() => {
        if (!active) return;
        setError('Missing incident ID');
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    api
      .get(`/incidents/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setIncident(data.incident);
        setSelectedAgentId(getEntityId(data.incident?.assignedTo));
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.error?.message ||
          'Unable to load incident details.'
        );
        setIncident(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!isAdmin) return;

    const loadAgents = async () => {
      try {
        const { data } = await api.get('/users/agents');
        setAgents(data.agents || []);
      } catch {
        // Non-fatal: assignment dropdown will show empty state
        setAgents([]);
      }
    };

    loadAgents();
  }, [isAdmin]);

  // Strict frontend permission checks mirroring backend rules
  const isOwner = Boolean(incident && getEntityId(incident.createdBy) === String(user?.id));
  const isAssignedAgent = Boolean(
    incident &&
      user?.role === 'agent' &&
      getEntityId(incident.assignedTo) === String(user?.id)
  );

  const canEdit = Boolean(incident && (isAdmin || (isOwner && incident.status === 'Open')));
  const canAssign = Boolean(
    incident && isAdmin && ['Open', 'Assigned', 'In Progress'].includes(incident.status)
  );
  const canStartProgress = Boolean(
    incident && (isAdmin || isAssignedAgent) && incident.status === 'Assigned'
  );
  const canResolve = Boolean(
    incident && (isAdmin || isAssignedAgent) && incident.status === 'In Progress'
  );
  const canClose = Boolean(incident && isAdmin && incident.status === 'Resolved');
  const canDelete = Boolean(incident && isAdmin);

  const openEditModal = () => {
    setEditForm({
      title: incident.title || '',
      description: incident.description || '',
      category: incident.category || '',
      priority: incident.priority || 'Medium'
    });
    setEditErrors({});
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const title = editForm.title.trim();
    const description = editForm.description.trim();

    if (title.length < 5) nextErrors.title = 'Title must contain at least 5 characters.';
    if (description.length < 10)
      nextErrors.description = 'Description must contain at least 10 characters.';
    if (!editForm.category) nextErrors.category = 'Please select a category.';

    if (Object.keys(nextErrors).length > 0) {
      setEditErrors(nextErrors);
      return;
    }

    try {
      setActionLoading(true);
      const { data } = await api.patch(`/incidents/${id}`, {
        title,
        description,
        category: editForm.category,
        priority: editForm.priority
      });
      setIncident(data.incident);
      setShowEditModal(false);
      toast.success('Incident updated successfully');
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to update incident'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAgentId) {
      toast.error('Please select a support agent');
      return;
    }

    const currentAgentId = getEntityId(incident.assignedTo);
    if (selectedAgentId === currentAgentId) {
      toast('This agent is already assigned to the incident.');
      return;
    }

    try {
      setActionLoading(true);
      const { data } = await api.patch(`/incidents/${id}/assign`, {
        agentId: selectedAgentId
      });
      setIncident(data.incident);
      toast.success(
        currentAgentId
          ? 'Incident reassigned successfully'
          : 'Incident assigned successfully'
      );
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to assign incident'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartProgress = async () => {
    try {
      setActionLoading(true);
      const { data } = await api.patch(`/incidents/${id}/status`, {
        status: 'In Progress'
      });
      setIncident(data.incident);
      toast.success('Incident marked as In Progress');
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to update status'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    const notes = resolutionNotes.trim();
    if (!notes) {
      setResolveError('Please provide resolution notes before resolving.');
      return;
    }

    try {
      setActionLoading(true);
      setResolveError('');
      const { data } = await api.patch(`/incidents/${id}/status`, {
        status: 'Resolved',
        resolutionNotes: notes
      });
      setIncident(data.incident);
      setShowResolveModal(false);
      setResolutionNotes('');
      toast.success('Incident resolved successfully');
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to resolve incident'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCloseConfirm = async () => {
    try {
      setActionLoading(true);
      const { data } = await api.patch(`/incidents/${id}/status`, {
        status: 'Closed'
      });
      setIncident(data.incident);
      setShowCloseModal(false);
      toast.success('Incident closed successfully');
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to close incident'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      setActionLoading(true);
      await api.delete(`/incidents/${id}`);
      toast.success('Incident deleted permanently');
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to delete incident'
      );
      setActionLoading(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    const body = commentText.trim();
    if (!body) {
      toast.error('Please write a comment before posting.');
      return;
    }

    try {
      setCommentSubmitting(true);
      const { data } = await api.post(`/incidents/${id}/comments`, { body });
      setIncident(data.incident);
      setCommentText('');
      toast.success('Comment posted');
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to post comment'
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading incident details..." />;
  }

  if (error) {
    return (
      <div className="dashboard-panel dashboard-error-panel" role="alert">
        <AlertCircle size={36} />
        <h3>{error}</h3>
        <div className="error-actions">
          <button type="button" className="btn-secondary" onClick={() => navigate('/incidents')}>
            <ArrowLeft size={16} />
            Back to Incidents
          </button>
          <button type="button" className="btn-primary" onClick={fetchIncident}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!incident) {
    return null;
  }

  const currentStepIndex = LIFECYCLE_STEPS.indexOf(incident.status);
  const timeline = [...(incident.timeline || [])].reverse();
  const comments = incident.comments || [];

  return (
    <div className="detail-page">
      {/* Top breadcrumb */}
      <div className="detail-topbar">
        <Link to="/incidents" className="incident-back">
          <ArrowLeft size={18} />
          Back to Incidents
        </Link>

        <button
          type="button"
          className="refresh-button"
          onClick={fetchIncident}
          disabled={loading || actionLoading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Header card */}
      <header className="detail-header-card">
        <div className="detail-header-main">
          <div className="detail-id-row">
            <span className="detail-ticket-id">#{shortId(incident._id)}</span>
            <span className={`inc-badge ${badgeClass(incident.status)}`}>
              {incident.status}
            </span>
            <span className={`inc-badge ${badgeClass(incident.priority)}`}>
              {incident.priority}
            </span>
            <span className="inc-badge category-pill">{incident.category}</span>
            <span className={`inc-badge ${getSlaBadgeClass(incident.sla?.status)}`}>
              <Clock size={12} />
              SLA {incident.sla?.status}: {getSlaLabel(incident.sla)}
            </span>
          </div>

          <h1>{incident.title}</h1>

          <p className="detail-header-sub">
            Reported by <strong>{incident.createdBy?.name || 'Unknown'}</strong> on{' '}
            {formatDateTime(incident.createdAt)}
            {incident.assignedTo?.name && (
              <>
                {' · '}Assigned to <strong>{incident.assignedTo.name}</strong>
              </>
            )}
          </p>
        </div>

        <div className="detail-header-actions">
          {canEdit && (
            <button
              type="button"
              className="btn-secondary"
              onClick={openEditModal}
              disabled={actionLoading}
            >
              <Edit3 size={16} />
              Edit
            </button>
          )}

          {canStartProgress && (
            <button
              type="button"
              className="btn-primary"
              onClick={handleStartProgress}
              disabled={actionLoading}
            >
              <PlayCircle size={16} />
              Start Progress
            </button>
          )}

          {canResolve && (
            <button
              type="button"
              className="btn-success"
              onClick={() => {
                setResolutionNotes(incident.resolutionNotes || '');
                setResolveError('');
                setShowResolveModal(true);
              }}
              disabled={actionLoading}
            >
              <CheckCircle2 size={16} />
              Resolve
            </button>
          )}

          {canClose && (
            <button
              type="button"
              className="btn-dark"
              onClick={() => setShowCloseModal(true)}
              disabled={actionLoading}
            >
              <Lock size={16} />
              Close Incident
            </button>
          )}
        </div>
      </header>

      {/* Lifecycle stepper */}
      <div className="lifecycle-stepper" aria-label="Incident lifecycle">
        {LIFECYCLE_STEPS.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;
          return (
            <div
              key={step}
              className={`stepper-item ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
            >
              <div className="stepper-dot">{isCompleted ? '✓' : index + 1}</div>
              <span>{step}</span>
            </div>
          );
        })}
      </div>

      {/* Main two-column layout */}
      <div className="detail-grid">
        <div className="detail-primary-col">
          {/* Description */}
          <section className="dashboard-panel detail-section">
            <h3 className="detail-section-title">
              <FileText size={18} />
              Description
            </h3>
            <p className="detail-description">{incident.description}</p>
          </section>

          {/* Resolution notes */}
          {incident.resolutionNotes && (
            <section className="dashboard-panel detail-section resolution-card">
              <h3 className="detail-section-title">
                <CheckCircle2 size={18} />
                Resolution Notes
              </h3>
              <p className="detail-description">{incident.resolutionNotes}</p>
              {incident.resolvedAt && (
                <small className="resolution-meta">
                  Resolved on {formatDateTime(incident.resolvedAt)}
                  {incident.closedAt && ` · Closed on ${formatDateTime(incident.closedAt)}`}
                </small>
              )}
            </section>
          )}

          {/* Comments */}
          <section className="dashboard-panel detail-section">
            <h3 className="detail-section-title">
              <MessageSquare size={18} />
              Comments ({comments.length})
            </h3>

            {comments.length === 0 ? (
              <p className="detail-empty-hint">
                No comments yet. Add an update or question below.
              </p>
            ) : (
              <div className="comments-list">
                {comments.map((comment, idx) => (
                  <article key={comment._id || idx} className="comment-item">
                    <div className="comment-avatar">
                      {getInitials(comment.author?.name || 'U')}
                    </div>
                    <div className="comment-content">
                      <div className="comment-header">
                        <strong>{comment.author?.name || 'User'}</strong>
                        {comment.author?.role && (
                          <span className={`comment-role role-${comment.author.role}`}>
                            {comment.author.role}
                          </span>
                        )}
                        <span className="comment-time" title={formatDateTime(comment.createdAt)}>
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="comment-body">{comment.body}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <form className="comment-form" onSubmit={handleCommentSubmit}>
              <textarea
                aria-label="Add a comment"
                placeholder="Write a comment or status update..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={3}
                maxLength={2000}
                disabled={commentSubmitting}
              />
              <div className="comment-form-footer">
                <small>{commentText.length}/2000</small>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={commentSubmitting || !commentText.trim()}
                >
                  <Send size={15} />
                  {commentSubmitting ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          </section>

          {/* Activity Timeline */}
          <section className="dashboard-panel detail-section">
            <h3 className="detail-section-title">
              <Activity size={18} />
              Activity Timeline ({timeline.length})
            </h3>

            {timeline.length === 0 ? (
              <p className="detail-empty-hint">No activity recorded yet.</p>
            ) : (
              <ol className="timeline-list">
                {timeline.map((event, idx) => (
                  <li key={event._id || idx} className="timeline-entry">
                    <div className={`timeline-marker action-${badgeClass(event.action)}`} />
                    <div className="timeline-body">
                      <div className="timeline-entry-head">
                        <span className="timeline-action-tag">
                          {getActionLabel(event.action)}
                        </span>
                        <span className="timeline-message">{event.message}</span>
                      </div>
                      <div className="timeline-entry-meta">
                        <span>
                          by <strong>{event.performedBy?.name || 'System'}</strong>
                          {event.performedBy?.role ? ` (${event.performedBy.role})` : ''}
                        </span>
                        {' · '}
                        <span title={formatDateTime(event.createdAt)}>
                          {formatDateTime(event.createdAt)}
                        </span>
                      </div>
                      {(event.previousValue || event.newValue) &&
                        event.action !== 'CREATED' &&
                        event.action !== 'COMMENT_ADDED' && (
                          <div className="timeline-diff">
                            {event.previousValue && (
                              <span>From: {formatActivityChange(event.previousValue)}</span>
                            )}
                            {event.newValue && (
                              <span>To: {formatActivityChange(event.newValue)}</span>
                            )}
                          </div>
                        )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Sidebar metadata & admin actions */}
        <aside className="detail-side-col">
          {/* Ticket Details Card */}
          <section className="dashboard-panel detail-side-card">
            <h3>Incident Details</h3>
            <dl className="detail-dl">
              <div>
                <dt>Ticket ID</dt>
                <dd className="mono">#{shortId(incident._id)}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{incident.category}</dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>
                  <span className={`inc-badge ${badgeClass(incident.priority)}`}>
                    {incident.priority}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={`inc-badge ${badgeClass(incident.status)}`}>
                    {incident.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt>SLA Target</dt>
                <dd>{incident.sla?.targetHours || '—'} hours</dd>
              </div>
              <div>
                <dt>SLA Due</dt>
                <dd>{incident.sla?.dueAt ? formatDateTime(incident.sla.dueAt) : '—'}</dd>
              </div>
              <div>
                <dt>Reported By</dt>
                <dd>
                  <strong>{incident.createdBy?.name || 'Unknown'}</strong>
                  {incident.createdBy?.email && (
                    <small className="block-muted">{incident.createdBy.email}</small>
                  )}
                </dd>
              </div>
              <div>
                <dt>Assigned To</dt>
                <dd>
                  {incident.assignedTo ? (
                    <>
                      <strong>{incident.assignedTo.name}</strong>
                      {incident.assignedTo.email && (
                        <small className="block-muted">{incident.assignedTo.email}</small>
                      )}
                    </>
                  ) : (
                    <span className="muted-text">Unassigned</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDateTime(incident.createdAt)}</dd>
              </div>
              <div>
                <dt>Last Updated</dt>
                <dd>{formatDateTime(incident.updatedAt)}</dd>
              </div>
              {incident.resolvedAt && (
                <div>
                  <dt>Resolved At</dt>
                  <dd>{formatDateTime(incident.resolvedAt)}</dd>
                </div>
              )}
              {incident.closedAt && (
                <div>
                  <dt>Closed At</dt>
                  <dd>{formatDateTime(incident.closedAt)}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Admin Assign / Reassign Card */}
          {canAssign && (
            <section className="dashboard-panel detail-side-card">
              <h3>
                <UserPlus size={16} />
                {incident.assignedTo ? 'Reassign Agent' : 'Assign Support Agent'}
              </h3>

              {agents.length === 0 ? (
                <div className="assign-empty">
                  <p>No support agents found.</p>
                  <Link to="/users" className="panel-link">
                    Promote an employee in User Management
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleAssignSubmit} className="assign-form">
                  <select
                    aria-label="Select support agent"
                    value={selectedAgentId}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    disabled={actionLoading}
                  >
                    <option value="">Select an agent...</option>
                    {agents.map((agent) => (
                      <option key={agent._id} value={agent._id}>
                        {agent.name} ({agent.email})
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    className="btn-primary full-width"
                    disabled={
                      actionLoading ||
                      !selectedAgentId ||
                      selectedAgentId === getEntityId(incident.assignedTo)
                    }
                  >
                    <UserCheck size={16} />
                    {actionLoading
                      ? 'Saving...'
                      : incident.assignedTo
                        ? 'Reassign Incident'
                        : 'Assign Incident'}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Permissions / Info note for Employees */}
          {user?.role === 'employee' && incident.status !== 'Open' && (
            <section className="dashboard-panel detail-side-card info-note-card">
              <ShieldCheck size={18} />
              <p>
                Editing is locked once an incident has been assigned or processed by the IT team. You can still post comments below.
              </p>
            </section>
          )}

          {/* Admin Danger Zone */}
          {canDelete && (
            <section className="dashboard-panel detail-side-card danger-zone-card">
              <h3>Danger Zone</h3>
              <p>
                Permanently deleting this incident removes all timeline events and comments.
              </p>
              <button
                type="button"
                className="btn-danger full-width"
                onClick={() => setShowDeleteModal(true)}
                disabled={actionLoading}
              >
                <Trash2 size={16} />
                Delete Incident
              </button>
            </section>
          )}
        </aside>
      </div>

      {/* Edit Incident Modal */}
      {showEditModal && (
        <div
          className="cd-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-incident-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setShowEditModal(false);
          }}
        >
          <div className="cd-modal cd-modal-lg">
            <div className="cd-modal-header">
              <h3 id="edit-incident-title">Edit Incident</h3>
              <button
                type="button"
                className="cd-modal-close"
                aria-label="Close modal"
                onClick={() => setShowEditModal(false)}
                disabled={actionLoading}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleEditSubmit} noValidate>
              <div className="cd-modal-body">
                <div className="incident-field">
                  <label htmlFor="edit-title">Title *</label>
                  <input
                    id="edit-title"
                    value={editForm.title}
                    maxLength={150}
                    onChange={(e) => {
                      setEditForm((prev) => ({ ...prev, title: e.target.value }));
                      if (editErrors.title) setEditErrors((p) => ({ ...p, title: '' }));
                    }}
                    className={editErrors.title ? 'input-error' : ''}
                  />
                  {editErrors.title && <span className="field-error">{editErrors.title}</span>}
                </div>

                <div className="incident-field">
                  <label htmlFor="edit-description">Description *</label>
                  <textarea
                    id="edit-description"
                    rows={5}
                    maxLength={5000}
                    value={editForm.description}
                    onChange={(e) => {
                      setEditForm((prev) => ({ ...prev, description: e.target.value }));
                      if (editErrors.description)
                        setEditErrors((p) => ({ ...p, description: '' }));
                    }}
                    className={editErrors.description ? 'input-error' : ''}
                  />
                  {editErrors.description && (
                    <span className="field-error">{editErrors.description}</span>
                  )}
                </div>

                <div className="incident-form-row">
                  <div className="incident-field">
                    <label htmlFor="edit-category">Category *</label>
                    <select
                      id="edit-category"
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, category: e.target.value }))
                      }
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="incident-field">
                    <label htmlFor="edit-priority">Priority *</label>
                    <select
                      id="edit-priority"
                      value={editForm.priority}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, priority: e.target.value }))
                      }
                    >
                      {PRIORITIES.map((prio) => (
                        <option key={prio} value={prio}>
                          {prio}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="cd-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowEditModal(false)}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Incident Modal */}
      {showResolveModal && (
        <div
          className="cd-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resolve-incident-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setShowResolveModal(false);
          }}
        >
          <div className="cd-modal">
            <div className="cd-modal-header">
              <h3 id="resolve-incident-title">Resolve Incident</h3>
              <button
                type="button"
                className="cd-modal-close"
                aria-label="Close modal"
                onClick={() => setShowResolveModal(false)}
                disabled={actionLoading}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleResolveSubmit}>
              <div className="cd-modal-body">
                <p>
                  Document the root cause and fix applied. Resolution notes are required before closing this incident.
                </p>
                <div className="incident-field">
                  <label htmlFor="resolution-notes">Resolution Notes *</label>
                  <textarea
                    id="resolution-notes"
                    rows={5}
                    maxLength={5000}
                    placeholder="Describe how the issue was resolved..."
                    value={resolutionNotes}
                    onChange={(e) => {
                      setResolutionNotes(e.target.value);
                      if (resolveError) setResolveError('');
                    }}
                    className={resolveError ? 'input-error' : ''}
                    required
                  />
                  {resolveError && <span className="field-error">{resolveError}</span>}
                </div>
              </div>

              <div className="cd-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowResolveModal(false)}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-success" disabled={actionLoading}>
                  {actionLoading ? 'Resolving...' : 'Mark as Resolved'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close Confirmation Modal */}
      <ConfirmModal
        open={showCloseModal}
        title="Close Incident"
        message={`Are you sure you want to close incident #${shortId(incident._id)} ("${incident.title}")? Closed incidents are locked from further status changes.`}
        confirmLabel="Close Incident"
        variant="primary"
        loading={actionLoading}
        onConfirm={handleCloseConfirm}
        onCancel={() => setShowCloseModal(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={showDeleteModal}
        title="Delete Incident"
        message={`This will permanently delete incident #${shortId(incident._id)} ("${incident.title}") and all associated timeline events and comments. This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        loading={actionLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
