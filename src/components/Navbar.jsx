import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <Link to="/">EduFlow</Link>
      </div>
      <nav className="navbar-links">
        <NavLink to="/" className={({ isActive }) => (isActive ? 'active' : '')}>Courses</NavLink>
        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>Dashboard</NavLink>
        {user?.role === 'admin' && (
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
            Admin
          </NavLink>
        )}
      </nav>
      <div className="navbar-actions">
        <button className="btn btn-tertiary theme-toggle" onClick={toggleTheme} type="button">
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>
        {user?.name ? (
          <>
            <span className="user-chip">{user.name}</span>
            <button className="btn btn-outline" onClick={logout}>Logout</button>
          </>
        ) : (
          <Link className="btn btn-primary" to="/auth/login">Login</Link>
        )}
      </div>
    </header>
  );
}

export default Navbar;
