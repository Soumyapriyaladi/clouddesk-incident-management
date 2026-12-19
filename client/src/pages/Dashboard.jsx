import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Clock,
  CheckCircle2,
  TrendingUp,
  RefreshCw,
  Plus,
  Users,
  AlertTriangle,
  ShieldCheck,
  UserCheck,
  ArrowRight,
  Eye
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { badgeClass, formatDate, shortId } from '../utils/formatters';
import { getSlaBadgeClass, getSlaLabel } from '../utils/sla';

const PRIORITY_COLORS = {
  Low: '#22c55e',
  Medium: '#eab308',
  High: '#f97316',
  Critical: '#ef4444'
};

export default function Dashboard() {
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/dashboard/stats');
      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Unable to load dashboard statistics.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/stats')
      .then((response) => {
        if (!active) return;
        setData(response.data);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.error?.message ||
          'Unable to load dashboard statistics.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading dashboard statistics..." />;
  }

  if (error) {
    return (
      <div className="dashboard-panel dashboard-error-panel" role="alert">
        <AlertTriangle size={32} />
        <h3>Failed to load dashboard</h3>
        <p>{error}</p>
        <button type="button" className="btn-primary" onClick={fetchDashboard}>
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const sla = stats.sla || {};
  const roleSummary = stats.roleSummary || {};
  const recentIncidents = data?.recentIncidents || [];

  const roleHeading =
    user?.role === 'admin'
      ? 'Organization-wide incident overview and SLA health.'
      : user?.role === 'agent'
        ? 'Your assigned support queue and reported incidents.'
        : 'Track the IT incidents you have submitted.';

  const cards = [
    {
      label:
        user?.role === 'admin'
          ? 'Total Incidents'
          : user?.role === 'agent'
            ? 'My Queue & Reported'
            : 'My Total Incidents',
      value: stats.total ?? 0,
      icon: Ticket,
      color: 'blue',
      link: '/incidents'
    },
    {
      label:
        user?.role === 'admin'
          ? 'Unassigned Open'
          : user?.role === 'agent'
            ? 'Active Assigned'
            : 'In Progress',
      value:
        user?.role === 'admin'
          ? roleSummary.unassigned ?? 0
          : user?.role === 'agent'
            ? roleSummary.activeAssigned ?? 0
            : roleSummary.myInProgress ?? 0,
      icon: Clock,
      color: 'orange',
      link:
        user?.role === 'admin'
          ? '/incidents?status=Open'
          : user?.role === 'agent'
            ? '/incidents?status=In%20Progress'
            : '/incidents?status=In%20Progress'
    },
    {
      label: 'Completed',
      value: stats.completed ?? 0,
      icon: CheckCircle2,
      color: 'green',
      link:
        (stats.byStatus?.Resolved ?? 0) > 0 && (stats.byStatus?.Closed ?? 0) === 0
          ? '/incidents?status=Resolved'
          : (stats.byStatus?.Closed ?? 0) > 0 && (stats.byStatus?.Resolved ?? 0) === 0
            ? '/incidents?status=Closed'
            : '/incidents'
    },
    {
      label: 'SLA Compliance',
      value: `${sla.complianceRate ?? 100}%`,
      icon: ShieldCheck,
      color: (sla.breachedActive ?? 0) > 0 ? 'red' : 'purple',
      link: '/incidents'
    }
  ];

  const priorityChartData = Object.entries(stats.byPriority || {}).map(
    ([name, count]) => ({
      name,
      count,
      fill: PRIORITY_COLORS[name] || '#2563eb'
    })
  );

  const categoryEntries = Object.entries(stats.byCategory || {}).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p>{roleHeading}</p>
        </div>

        <div className="dashboard-heading-actions">
          <button
            type="button"
            className="refresh-button"
            onClick={fetchDashboard}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link to="/incidents/new" className="btn-primary">
            <Plus size={17} />
            {user?.role === 'employee' ? 'Report Incident' : 'New Incident'}
          </Link>
        </div>
      </div>

      {/* Role-specific quick strip */}
      <div className="role-strip">
        {user?.role === 'admin' && (
          <>
            <div className="role-strip-item">
              <Users size={18} />
              <span>
                <strong>{roleSummary.totalUsers ?? 0}</strong> Users
              </span>
            </div>
            <div className="role-strip-item">
              <UserCheck size={18} />
              <span>
                <strong>{roleSummary.totalAgents ?? 0}</strong> Support Agents
              </span>
            </div>
            <div className="role-strip-item">
              <TrendingUp size={18} />
              <span>
                <strong>{stats.resolutionRate ?? 0}%</strong> Resolution Rate
              </span>
            </div>
            <Link to="/users" className="role-strip-link">
              Manage Users <ArrowRight size={15} />
            </Link>
          </>
        )}

        {user?.role === 'agent' && (
          <>
            <div className="role-strip-item">
              <UserCheck size={18} />
              <span>
                <strong>{roleSummary.assignedToMe ?? 0}</strong> Assigned to Me
              </span>
            </div>
            <div className="role-strip-item">
              <Ticket size={18} />
              <span>
                <strong>{roleSummary.reportedByMe ?? 0}</strong> Reported by Me
              </span>
            </div>
            <div className="role-strip-item">
              <TrendingUp size={18} />
              <span>
                <strong>{stats.resolutionRate ?? 0}%</strong> Resolution Rate
              </span>
            </div>
            <Link to="/incidents?status=Assigned" className="role-strip-link">
              View Assigned Queue <ArrowRight size={15} />
            </Link>
          </>
        )}

        {user?.role === 'employee' && (
          <>
            <div className="role-strip-item">
              <Clock size={18} />
              <span>
                <strong>{roleSummary.myOpen ?? 0}</strong> Open
              </span>
            </div>
            <div className="role-strip-item">
              <CheckCircle2 size={18} />
              <span>
                <strong>{roleSummary.myResolved ?? 0}</strong> Resolved / Closed
              </span>
            </div>
            <div className="role-strip-item">
              <TrendingUp size={18} />
              <span>
                <strong>{stats.resolutionRate ?? 0}%</strong> Resolution Rate
              </span>
            </div>
            <Link to="/incidents" className="role-strip-link">
              View My Incidents <ArrowRight size={15} />
            </Link>
          </>
        )}
      </div>

      {/* Primary KPI Cards */}
      <div className="stats-grid">
        {cards.map(({ label, value, icon: Icon, color, link }) => (
          <Link to={link} className="stat-card stat-card-link" key={label}>
            <div className="stat-card-top">
              <div className={`stat-icon ${color}`}>
                <Icon size={22} />
              </div>
              <ArrowRight size={16} className="stat-arrow" />
            </div>
            <p>{label}</p>
            <h2>{value}</h2>
          </Link>
        ))}
      </div>

      {/* SLA Health Breakdown */}
      <section className="dashboard-panel sla-overview-panel">
        <div className="panel-header-row">
          <h3>SLA Health Overview</h3>
          <span className="panel-subtitle">
            Priority targets: Critical 4h · High 8h · Medium 24h · Low 72h
          </span>
        </div>

        <div className="sla-stats-grid">
          <div className="sla-stat on-track">
            <span>On Track</span>
            <strong>{sla.onTrack ?? 0}</strong>
          </div>
          <div className="sla-stat at-risk">
            <span>At Risk</span>
            <strong>{sla.atRisk ?? 0}</strong>
          </div>
          <div className="sla-stat breached">
            <span>Breached</span>
            <strong>{sla.breached ?? 0}</strong>
            <small>
              {sla.breachedActive ?? 0} active · {sla.breachedCompleted ?? 0} closed late
            </small>
          </div>
          <div className="sla-stat met">
            <span>SLA Met</span>
            <strong>{sla.met ?? 0}</strong>
          </div>
        </div>
      </section>

      {/* Charts */}
      <div className="charts-grid">
        <section className="dashboard-panel">
          <h3>Incidents by Status</h3>

          {Object.entries(stats.byStatus || {}).map(([label, value]) => (
            <div className="chart-row" key={label}>
              <div className="chart-label">
                <Link
                  to={`/incidents?status=${encodeURIComponent(label)}`}
                  className="chart-label-link"
                >
                  {label}
                </Link>
                <strong>{value}</strong>
              </div>

              <div className="chart-track">
                <div
                  className={`chart-fill status-fill-${badgeClass(label)}`}
                  style={{
                    width: `${stats.total ? (value / stats.total) * 100 : 0}%`
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="dashboard-panel">
          <h3>Incidents by Priority</h3>
          <div className="recharts-container">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={priorityChartData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 13
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {priorityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Category Distribution */}
      <section className="dashboard-panel category-panel">
        <h3>Incidents by Category</h3>
        <div className="category-grid">
          {categoryEntries.map(([category, count]) => (
            <Link
              to={`/incidents?category=${encodeURIComponent(category)}`}
              className="category-tile"
              key={category}
            >
              <span>{category}</span>
              <strong>{count}</strong>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Incidents */}
      <section className="dashboard-panel">
        <div className="panel-header-row">
          <h3>Recent Incidents</h3>
          <Link to="/incidents" className="panel-link">
            View all incidents <ArrowRight size={15} />
          </Link>
        </div>

        {recentIncidents.length === 0 ? (
          <div className="empty-state">
            <Ticket size={38} />
            <h3>No incidents yet</h3>
            <p>
              {user?.role === 'employee'
                ? 'Submit your first IT support request to see it here.'
                : 'Recent incidents will appear here as they are created.'}
            </p>
            <Link to="/incidents/new" className="btn-primary empty-state-cta">
              <Plus size={16} />
              Report Incident
            </Link>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {recentIncidents.map((incident) => (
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
                        title={`Target: ${incident.sla?.targetHours || '—'}h`}
                      >
                        {getSlaLabel(incident.sla)}
                      </span>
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
      </section>
    </div>
  );
}
