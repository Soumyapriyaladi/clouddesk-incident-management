import { useCallback, useEffect, useState } from 'react';
import {
  Users as UsersIcon,
  Search,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserCog,
  ArrowUpCircle,
  ArrowDownCircle,
  AlertCircle,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getInitials } from '../utils/formatters';
import '../styles/incidents.css';

export default function Users() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingChange, setPendingChange] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/users', { params });
      setUsers(data.users || []);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Unable to load users. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleConfirmRoleChange = async () => {
    if (!pendingChange) return;
    const { targetUser, nextRole } = pendingChange;

    try {
      setUpdating(true);
      await api.patch(`/users/${targetUser._id}/role`, { role: nextRole });
      toast.success(
        `${targetUser.name} is now ${nextRole === 'agent' ? 'a Support Agent' : 'an Employee'}`
      );
      setPendingChange(null);
      fetchUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to update user role'
      );
    } finally {
      setUpdating(false);
    }
  };

  const totalCount = users.length;
  const employeeCount = users.filter((u) => u.role === 'employee').length;
  const agentCount = users.filter((u) => u.role === 'agent').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="incidents-page users-page">
      <div className="incidents-heading">
        <div>
          <h1>User Management</h1>
          <p>View organization accounts, incident workload, and manage support agent roles.</p>
        </div>

        <button
          type="button"
          className="inc-secondary"
          onClick={fetchUsers}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Role Summary Cards */}
      <div className="users-stats-grid">
        <div className="stat-card compact">
          <div className="stat-icon blue">
            <UsersIcon size={20} />
          </div>
          <div>
            <p>Matching Users</p>
            <h2>{totalCount}</h2>
          </div>
        </div>
        <div className="stat-card compact">
          <div className="stat-icon orange">
            <UserCog size={20} />
          </div>
          <div>
            <p>Employees</p>
            <h2>{employeeCount}</h2>
          </div>
        </div>
        <div className="stat-card compact">
          <div className="stat-icon purple">
            <UserCheck size={20} />
          </div>
          <div>
            <p>Support Agents</p>
            <h2>{agentCount}</h2>
          </div>
        </div>
        <div className="stat-card compact">
          <div className="stat-icon green">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p>Admins</p>
            <h2>{adminCount}</h2>
          </div>
        </div>
      </div>

      <div className="incidents-panel">
        <div className="incident-filters">
          <div className="incident-search">
            <Search size={18} />
            <input
              aria-label="Search users"
              placeholder="Search by name or email..."
              value={search}
              maxLength={100}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="search-clear-btn"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="employee">Employee</option>
            <option value="agent">Agent</option>
            <option value="admin">Admin</option>
          </select>

          {(search || roleFilter) && (
            <button
              type="button"
              className="inc-secondary"
              onClick={() => {
                setSearch('');
                setRoleFilter('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="incident-count">
          {totalCount} user{totalCount !== 1 ? 's' : ''} displayed
        </div>

        {loading ? (
          <div className="incident-loading-wrap">
            <LoadingSpinner message="Loading users..." />
          </div>
        ) : error ? (
          <div className="incident-error" role="alert">
            <AlertCircle size={28} />
            <p>{error}</p>
            <button type="button" className="inc-secondary" onClick={fetchUsers}>
              Try Again
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="incident-empty">
            <UsersIcon size={40} />
            <h3>No users found</h3>
            <p>Try adjusting your search or role filter.</p>
          </div>
        ) : (
          <div className="incident-table-wrapper">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Reported</th>
                  <th>Assigned</th>
                  <th>Joined</th>
                  <th>Role Action</th>
                </tr>
              </thead>

              <tbody>
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?.id);
                  const isAdminAccount = u.role === 'admin';
                  const hasActiveAssigned = (u.activeAssignedCount || 0) > 0;

                  return (
                    <tr key={u._id}>
                      <td>
                        <div className="user-cell">
                          <div className={`user-avatar role-${u.role}`}>
                            {getInitials(u.name)}
                          </div>
                          <div>
                            <strong>
                              {u.name}
                              {isSelf && <span className="self-tag">You</span>}
                            </strong>
                            <small>{u.email}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className={`inc-badge role-pill-${u.role}`}>
                          {u.role}
                        </span>
                      </td>

                      <td>{u.createdCount ?? 0}</td>

                      <td>
                        {u.role === 'agent' || (u.assignedCount ?? 0) > 0 ? (
                          <span>
                            {u.assignedCount ?? 0}
                            {hasActiveAssigned && (
                              <small className="active-workload">
                                {u.activeAssignedCount} active
                              </small>
                            )}
                          </span>
                        ) : (
                          <span className="muted-text">—</span>
                        )}
                      </td>

                      <td>{formatDate(u.createdAt)}</td>

                      <td>
                        {isAdminAccount ? (
                          <span className="protected-label">
                            <ShieldCheck size={14} />
                            Protected
                          </span>
                        ) : u.role === 'employee' ? (
                          <button
                            type="button"
                            className="inc-action-btn promote"
                            onClick={() =>
                              setPendingChange({ targetUser: u, nextRole: 'agent' })
                            }
                          >
                            <ArrowUpCircle size={15} />
                            Promote to Agent
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="inc-action-btn demote"
                            disabled={hasActiveAssigned}
                            title={
                              hasActiveAssigned
                                ? `Reassign ${u.activeAssignedCount} active incident(s) before changing role`
                                : 'Change role back to Employee'
                            }
                            onClick={() =>
                              setPendingChange({ targetUser: u, nextRole: 'employee' })
                            }
                          >
                            <ArrowDownCircle size={15} />
                            Set as Employee
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(pendingChange)}
        title={
          pendingChange?.nextRole === 'agent'
            ? 'Promote to Support Agent'
            : 'Change Role to Employee'
        }
        message={
          pendingChange?.nextRole === 'agent'
            ? `Promote ${pendingChange?.targetUser?.name} (${pendingChange?.targetUser?.email}) to Support Agent? They will be able to receive assigned incidents and update ticket statuses.`
            : `Change ${pendingChange?.targetUser?.name}'s role back to Employee? They will no longer receive assigned support incidents.`
        }
        confirmLabel={
          pendingChange?.nextRole === 'agent' ? 'Promote to Agent' : 'Confirm Change'
        }
        variant={pendingChange?.nextRole === 'agent' ? 'primary' : 'danger'}
        loading={updating}
        onConfirm={handleConfirmRoleChange}
        onCancel={() => setPendingChange(null)}
      />
    </div>
  );
}
