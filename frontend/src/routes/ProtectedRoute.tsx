import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/**
 * ProtectedRoute restricts access to authenticated users.
 * If not authenticated, redirects to login page.
 */
const ProtectedRoute: React.FC = () => {
  const { isAuthenticated } = useContext(AuthContext);

  if (!isAuthenticated) {
    // Redirect to login page with optional state for message
    return <Navigate to="/login" replace state={{ from: window.location.pathname }} />;
  }

  // Render child routes if authenticated
  return <Outlet />;
};

export default ProtectedRoute;