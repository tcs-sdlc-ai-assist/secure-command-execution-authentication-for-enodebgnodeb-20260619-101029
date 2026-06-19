import React, { useState, useContext, FormEvent } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

/**
 * CommandExecution component
 * UI for executing commands on eNodeb/GnodeB devices.
 * Only visible to authenticated System Administrators.
 */
const CommandExecution: React.FC = () => {
  const { isAuthenticated, user, token } = useContext(AuthContext);

  // Only show UI if authenticated and user is System Administrator
  const isAdmin =
    isAuthenticated &&
    user &&
    Array.isArray(user.roles) &&
    user.roles.includes('SystemAdministrator');

  const [deviceId, setDeviceId] = useState('');
  const [command, setCommand] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isAdmin) {
    // UI is gated; do not render for unauthenticated/non-admin users
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    setError(null);

    if (!deviceId || !command) {
      setError('Device and command are required.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        '/api/commands/execute',
        { deviceId, command },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      setResult(response.data.result ? JSON.stringify(response.data.result, null, 2) : response.data.message);
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Failed to execute command.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="command-execution-container">
      <h2>Command Execution</h2>
      <form onSubmit={handleSubmit} className="command-form">
        <div>
          <label htmlFor="deviceId">Device ID:</label>
          <input
            id="deviceId"
            type="text"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            required
            disabled={loading}
            autoComplete="off"
          />
        </div>
        <div>
          <label htmlFor="command">Command:</label>
          <select
            id="command"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            required
            disabled={loading}
          >
            <option value="">Select command</option>
            <option value="status">Status</option>
            <option value="restart">Restart</option>
            <option value="update">Update</option>
            {/* Add more allowed commands as needed */}
          </select>
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Executing...' : 'Execute'}
        </button>
      </form>
      {result && (
        <div className="command-result">
          <h4>Result</h4>
          <pre>{result}</pre>
        </div>
      )}
      {error && (
        <div className="command-error" style={{ color: 'red' }}>
          {error}
        </div>
      )}
    </div>
  );
};

export default CommandExecution;