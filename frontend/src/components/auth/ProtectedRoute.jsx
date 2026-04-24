import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const FullPageLoader = () => (
  <div className="status-screen">
    <div className="status-card">
      <h2>Loading your workspace</h2>
      <p>Checking your HEPS session...</p>
    </div>
  </div>
);

const ProtectedRoute = ({ allowedRole, children }) => {
  const { isAuthenticated, isReady, user } = useAuth();
  const location = useLocation();

  if (!isReady) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRole && user?.role !== allowedRole) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  return children;
};

export default ProtectedRoute;
