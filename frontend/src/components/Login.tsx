import React, { useState, useContext, FormEvent } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

/**
 * Login component for SSO/token-based authentication.
 * Handles login form, token retrieval, and updates authentication context.
 */
const Login: React.FC = () => {
  const { login, isAuthenticated, user } = useContext(AuthContext);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // If already authenticated, show a message
  if (isAuthenticated && user) {
    return (
      <div>
        <h2>Welcome, {user.username}!</h2>
        <p>You are already logged in.</p>
      </div>
    );
  }

  // Handle login via username/password (token-based)
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Example: POST to /api/auth/login to get JWT
      const response = await axios.post(
        '/api/auth/login',
        { username, password },
        { headers: { 'Content-Type': 'application/json' } }
      );
      if (response.data && response.data.token) {
        login(response.data.token);
      } else {
        setError('Invalid login response.');
      }
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Login failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle login via direct token input (for SSO or external token)
  const handleTokenLogin = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!tokenInput) {
      setError('Token is required.');
      return;
    }
    login(tokenInput);
  };

  // Optionally, SSO redirect handler (for real SSO integration)
  const handleSSO = () => {
    window.location.href = '/api/auth/sso'; // Backend should handle SSO redirect
  };

  return (
    <div className="login-container">
      <h2>System Administrator Login</h2>
      <form onSubmit={handleLogin} className="login-form">
        <div>
          <label htmlFor="username">Username:</label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div>
          <label htmlFor="password">Password:</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <div style={{ margin: '1em 0', textAlign: 'center' }}>
        <strong>OR</strong>
      </div>

      <form onSubmit={handleTokenLogin} className="token-form">
        <div>
          <label htmlFor="token">SSO/Access Token:</label>
          <input
            id="token"
            type="text"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            disabled={loading}
            autoComplete="off"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Authenticating...' : 'Login with Token'}
        </button>
      </form>

      <div style={{ margin: '1em 0', textAlign: 'center' }}>
        <button type="button" onClick={handleSSO} disabled={loading}>
          Login with SSO
        </button>
      </div>

      {error && (
        <div className="login-error" style={{ color: 'red' }}>
          {error}
        </div>
      )}
    </div>
  );
};

export default Login;