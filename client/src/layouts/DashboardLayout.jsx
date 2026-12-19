import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Cloud,
  LayoutDashboard,
  Ticket,
  PlusCircle,
  Users,
  LogOut,
  CircleUserRound,
  Menu,
  X,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const incidentsLabel =
    user?.role === 'admin'
      ? 'All Incidents'
      : user?.role === 'agent'
        ? 'Assigned & My Queue'
        : 'My Incidents';

  const newIncidentLabel =
    user?.role === 'employee' ? 'Report Incident' : 'New Incident';

  const workspaceTitle =
    user?.role === 'admin'
      ? 'Admin Console'
      : user?.role === 'agent'
        ? 'Agent Support Desk'
        : 'Employee Portal';

  const links = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      isActiveMatch: (path) => path === '/dashboard'
    },
    {
      to: '/incidents',
      label: incidentsLabel,
      icon: Ticket,
      isActiveMatch: (path) =>
        path === '/incidents' ||
        (path.startsWith('/incidents/') && path !== '/incidents/new')
    },
    {
      to: '/incidents/new',
      label: newIncidentLabel,
      icon: PlusCircle,
      isActiveMatch: (path) => path === '/incidents/new'
    }
  ];

  if (user?.role === 'admin') {
    links.push({
      to: '/users',
      label: 'User Management',
      icon: Users,
      isActiveMatch: (path) => path.startsWith('/users')
    });
  }

  return (
    <div className="dashboard-layout">
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <div className="sidebar-brand">
            <Cloud size={28} />
            <span>CloudDesk</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <p className="sidebar-label">
          {user?.role === 'admin' ? 'ADMINISTRATION' : 'WORKSPACE'}
        </p>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, isActiveMatch }) => {
            const active = isActiveMatch(location.pathname);
            return (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`nav-item ${active ? 'active' : ''}`}
              >
                <Icon size={20} />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <CircleUserRound size={32} />
            <div className="sidebar-user-meta">
              <strong>{user?.name}</strong>
              <small>{user?.role}</small>
            </div>
          </div>

          <button type="button" className="logout-button" onClick={logout}>
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} />
            </button>
            <span className="topbar-title">{workspaceTitle}</span>
          </div>

          <div className="topbar-user">
            <span className={`role-badge role-${user?.role}`}>
              <ShieldCheck size={14} />
              {user?.role}
            </span>
            <span className="topbar-name">{user?.name}</span>
            <CircleUserRound size={26} />
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
