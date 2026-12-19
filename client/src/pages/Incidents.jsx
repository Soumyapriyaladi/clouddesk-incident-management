import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  Ticket,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { badgeClass, formatDate, shortId } from '../utils/formatters';
import { getSlaBadgeClass, getSlaLabel } from '../utils/sla';
import '../styles/incidents.css';

const STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const CATEGORIES = ['Hardware', 'Software', 'Network', 'Security', 'Access', 'Other'];

export default function Incidents() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [incidents, setIncidents] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [priority, setPriority] = useState(searchParams.get('priority') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [page, setPage] = useState(() => {
    const parsed = Number(searchParams.get('page'));
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  // Sync filters to URL query params for bookmarkable/shareable state
  useEffect(() => {
    const next = {};
    if (search.trim()) next.search = search.trim();
    if (status) next.status = status;
    if (priority) next.priority = priority;
    if (category) next.category = category;
    if (page > 1) next.page = String(page);
    setSearchParams(next, { replace: true });
  }, [search, status, priority, category, page, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');

        const params = { page, limit: 10 };

        if (search.trim()) params.search = search.trim();
        if (status) params.status = status;
        if (priority) params.priority = priority;
        if (category) params.category = category;

        const { data } = await api.get('/incidents', {
          params,
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        setIncidents(data.incidents || []);
        setTotal(data.total || 0);
        setTotalPages(Math.max(1, data.totalPages || 1));
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.error?.message ||
          'Unable to load incidents. Please try again.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, status, priority, category, page, refresh]);

  const hasFilters = Boolean(search.trim() || status || priority || category);

  function clearFilters() {
    setSearch('');
    setStatus('');
    setPriority('');
    setCategory('');
    setPage(1);
  }

  const pageTitle =
    user?.role === 'admin'
      ? 'All Incidents'
      : user?.role === 'agent'
        ? 'Support Queue'
        : 'My Incidents';

  const pageSubtitle =
    user?.role === 'admin'
      ? 'Manage, assign, and oversee every IT incident across the organization.'
      : user?.role === 'agent'
        ? 'Incidents assigned to you and issues you have reported.'
        : 'Track the status and resolution progress of your submitted incidents.';

  return (
    <div className="incidents-page">
      <div className="incidents-heading">
        <div>
          <h1>{pageTitle}</h1>
          <p>{pageSubtitle}</p>
        </div>

        <Link to="/incidents/new" className="inc-primary">
          <Plus size={18} />
          {user?.role === 'employee' ? 'Report Incident' : 'New Incident'}
        </Link>
      </div>

      <div className="incidents-panel">
        <div className="incident-filters">
          <div className="incident-search">
            <Search size={18} />
            <input
              aria-label="Search incidents"
              placeholder="Search by title or description..."
              value={search}
              maxLength={100}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                className="search-clear-btn"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              className="inc-secondary"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          )}

          <button
            type="button"
            className="inc-secondary"
            aria-label="Refresh incidents"
            onClick={() => setRefresh((v) => v + 1)}
          >
            <RefreshCw size={16} />
          </button>
        </div>

        <div className="incident-count">
          Showing {incidents.length} of {total} incident{total !== 1 ? 's' : ''}
          {hasFilters ? ' (filtered)' : ''}
        </div>

        {loading ? (
          <div className="incident-loading-wrap">
            <LoadingSpinner message="Loading incidents..." />
          </div>
        ) : error ? (
          <div className="incident-error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="inc-secondary"
              onClick={() => setRefresh((v) => v + 1)}
            >
              <RefreshCw size={15} />
              Try Again
            </button>
          </div>
        ) : incidents.length === 0 ? (
          <div className="incident-empty">
            <Ticket size={42} />
            <h3>No incidents found</h3>
            <p>
              {hasFilters
                ? 'Try adjusting your search keyword or filters.'
                : 'No incidents have been reported yet.'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                className="inc-secondary"
                onClick={clearFilters}
              >
                Reset Filters
              </button>
            ) : (
              <Link to="/incidents/new" className="inc-primary">
                <Plus size={16} />
                Create First Incident
              </Link>
            )}
          </div>
        ) : (
          <div className="incident-table-wrapper">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA</th>
                  <th>Assigned To</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {incidents.map((incident) => (
                  <tr key={incident._id}>
                    <td>
                      <Link
                        to={`/incidents/${incident._id}`}
                        className="table-title-link"
                      >
                        <strong>{incident.title}</strong>
                      </Link>
                      <small>#{shortId(incident._id)}</small>
                    </td>

                    <td>{incident.category}</td>

                    <td>
                      <span
                        className={`inc-badge ${badgeClass(incident.priority)}`}
                      >
                        {incident.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`inc-badge ${badgeClass(incident.status)}`}
                      >
                        {incident.status}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`inc-badge ${getSlaBadgeClass(incident.sla?.status)}`}
                        title={`SLA: ${incident.sla?.status} (${incident.sla?.targetHours || '—'}h target)`}
                      >
                        {getSlaLabel(incident.sla)}
                      </span>
                    </td>

                    <td>
                      {incident.assignedTo?.name || (
                        <span className="muted-text">Unassigned</span>
                      )}
                    </td>

                    <td>{formatDate(incident.createdAt)}</td>

                    <td>
                      <Link
                        to={`/incidents/${incident._id}`}
                        className="inc-view"
                      >
                        <Eye size={15} />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="incident-pagination">
          <span>
            Page {page} of {totalPages}
          </span>

          <div>
            <button
              type="button"
              className="inc-secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              className="inc-secondary"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
