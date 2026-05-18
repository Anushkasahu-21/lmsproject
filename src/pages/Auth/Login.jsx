import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import InputField from '../../components/InputField';
import { validateEmail, validatePassword } from '../../utils/validators';

function Login() {
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    setErrors({ ...errors, [name]: '' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = {};

    if (!validateEmail(form.email)) validation.email = 'Enter a valid email address';
    if (!validatePassword(form.password)) validation.password = 'Password must be at least 8 characters';

    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }

    const result = await login({ email: form.email, password: form.password });
    if (result.success) {
      navigate(result.role === 'admin' ? '/admin' : '/dashboard');
    } else {
      setMessage(result.message);
    }
  };

  return (
    <div className="auth-form auth-form-advanced">
      <div className="auth-splash">
        <span className="eyebrow">Secure LMS access</span>
        <h2>Welcome back to EduFlow</h2>
        <p>Login to continue your learning journey with premium courses and personalized dashboard insights.</p>

        <ul className="feature-list">
          <li>Instant access to course progress and analytics</li>
          <li>Manage your learning path and completed courses</li>
          <li>Transparent enrollment and curriculum management</li>
        </ul>
      </div>

      <form className="auth-form-panel" onSubmit={handleSubmit} noValidate>
        <div>
          <h2>Login to your account</h2>
          <p className="text-muted">Sign in with your backend credentials to access the student or admin dashboard.</p>
          <p className="form-note">If no backend URL is configured, the app will use local mock auth for login/register.</p>
        </div>

        <InputField
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="student@example.com"
        />
        <InputField
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          placeholder="Enter your password"
        />

        <div className="form-actions">
          <label className="form-remember">
            <input
              type="checkbox"
              name="remember"
              checked={form.remember}
              onChange={handleChange}
            />
            Remember me
          </label>
          <Link to="/auth/forgot" className="text-muted">
            Forgot password?
          </Link>
        </div>

        {message && <p className="alert alert-error">{message}</p>}

        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Login securely'}
        </button>

        <p className="auth-cta text-center">
          New to EduFlow? <Link to="/auth/register">Create your free account</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
