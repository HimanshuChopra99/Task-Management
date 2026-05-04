import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  RiDashboardLine, RiFolderLine, RiTaskLine,
  RiTeamLine, RiUserLine, RiLogoutBoxLine, RiMenuLine, RiCloseLine,
} from 'react-icons/ri';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: <RiDashboardLine /> },
    { to: '/projects', label: 'Projects', icon: <RiFolderLine /> },
    { to: '/tasks', label: 'Tasks', icon: <RiTaskLine /> },
    ...(isAdmin ? [{ to: '/team', label: 'Team', icon: <RiTeamLine /> }] : []),
    { to: '/profile', label: 'Profile', icon: <RiUserLine /> },
  ];

  return (
    <>
      <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
        {open ? <RiCloseLine /> : <RiMenuLine />}
      </button>

      <div
        className={`sidebar-overlay ${open ? 'visible' : ''}`}
        onClick={() => setOpen(false)}
      />

      <aside className={`sidebar ${open ? '' : 'collapsed'}`} style={{ transform: open ? 'translateX(0)' : '' }}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <h2>Team<span>Flow</span></h2>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} />
              ) : (
                initials
              )}
            </div>
            <div className="sidebar-user-info">
              <p>{user?.name}</p>
              <span className={`badge badge-${user?.role}`}>{user?.role}</span>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout}>
            <RiLogoutBoxLine /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
};

// Desktop sidebar is always visible — override the collapsed logic
const SidebarWrapper = () => {
  const [open, setOpen] = useState(false);
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: <RiDashboardLine /> },
    { to: '/projects', label: 'Projects', icon: <RiFolderLine /> },
    { to: '/tasks', label: 'Tasks', icon: <RiTaskLine /> },
    ...(isAdmin ? [{ to: '/team', label: 'Team', icon: <RiTeamLine /> }] : []),
    { to: '/profile', label: 'Profile', icon: <RiUserLine /> },
  ];

  return (
    <>
      <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
        {open ? <RiCloseLine /> : <RiMenuLine />}
      </button>

      {open && (
        <div className="sidebar-overlay visible" onClick={() => setOpen(false)} />
      )}

      <aside className="sidebar" style={{}}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <h2>Team<span>Flow</span></h2>
        </div>
        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {user?.avatar ? <img src={user.avatar} alt={user.name} /> : initials}
            </div>
            <div className="sidebar-user-info">
              <p>{user?.name}</p>
              <span className={`badge badge-${user?.role}`}>{user?.role}</span>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout}>
            <RiLogoutBoxLine /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {open && (
        <aside className="sidebar" style={{ transform: 'translateX(0)', zIndex: 101 }}>
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">⚡</div>
            <h2>Team<span>Flow</span></h2>
          </div>
          <nav className="sidebar-nav">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                onClick={() => setOpen(false)}
              >
                {link.icon}
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="sidebar-user">
              <div className="sidebar-avatar">
                {user?.avatar ? <img src={user.avatar} alt={user.name} /> : initials}
              </div>
              <div className="sidebar-user-info">
                <p>{user?.name}</p>
                <span className={`badge badge-${user?.role}`}>{user?.role}</span>
              </div>
            </div>
            <button className="btn-logout" onClick={handleLogout}>
              <RiLogoutBoxLine /> Sign out
            </button>
          </div>
        </aside>
      )}
    </>
  );
};

export default SidebarWrapper;
