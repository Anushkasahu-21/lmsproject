import { useState } from 'react';
import InputField from '../../components/InputField';
import { validateEmail } from '../../utils/validators';
import { requestPasswordReset } from '../../services/api';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const response = await requestPasswordReset(email);
      setStatus(response.message);
    } catch (error) {
      setStatus(error.response?.data?.message || error.message || 'Unable to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form">
      <h2>Reset your password</h2>
      <p className="text-muted">Enter your email and we will send reset instructions.</p>
      <form onSubmit={handleSubmit} noValidate>
        <InputField
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={error}
          placeholder="student@example.com"
        />
        {status && <p className="alert alert-success">{status}</p>}
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
    </div>
  );
}

export default ForgotPassword;
