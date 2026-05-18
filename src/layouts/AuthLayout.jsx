import { Outlet, Link } from 'react-router-dom';

function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <h1>EduFlow</h1>
          <p>Learn, grow, succeed.</p>
        </div>
        <Outlet />
        <p className="text-center text-sm text-slate-500">
          Need help? <Link to="/auth/forgot">Forgot password</Link>
        </p>
      </div>
    </div>
  );
}

export default AuthLayout;
