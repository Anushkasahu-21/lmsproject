import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import InputField from '../../components/InputField';
import { validateEmail, validatePassword } from '../../utils/validators';
import { registerUser } from '../../services/api';

function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'student' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = {};

    if (!form.name.trim()) validation.name = 'Name is required';
    if (!validateEmail(form.email)) validation.email = 'Use a valid email address';
    if (!validatePassword(form.password)) validation.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirm) validation.confirm = 'Passwords do not match';
    if (!['student', 'admin'].includes(form.role)) validation.role = 'Choose a valid account type';

    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      });
      setMessage('Account created successfully. Please login.');
      setTimeout(() => navigate('/auth/login'), 900);
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form">
      <h2>Create your account</h2>
      <p className="text-muted">Choose a student or admin role and start using EduFlow.</p>
      <form onSubmit={handleSubmit} noValidate>
        <InputField
          label="Full Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="Jane Doe"
        />
        <div className="field-group">
          <label htmlFor="role">Account type</label>
          <select id="role" name="role" value={form.role} onChange={handleChange} className={errors.role ? 'input-error' : ''}>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
          {errors.role && <p className="field-help">{errors.role}</p>}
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
          placeholder="Choose a secure password"
        />
        <InputField
          label="Confirm Password"
          name="confirm"
          type="password"
          value={form.confirm}
          onChange={handleChange}
          error={errors.confirm}
          placeholder="Re-enter password"
        />
        {message && <p className="alert alert-success">{message}</p>}
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <p className="auth-cta">
        Already registered? <Link to="/auth/login">Login</Link>
      </p>
    </div>
  );
}

export default Register;
