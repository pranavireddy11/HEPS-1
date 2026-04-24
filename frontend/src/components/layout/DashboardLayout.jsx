import React from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../../hooks/useAuth';

const DashboardLayout = ({ children, role, userName }) => {
  const { user } = useAuth();
  const resolvedRole = role || user?.role || 'caregiver';
  const resolvedUserName = userName || user?.username || 'User';

  return (
    <div className="layout">
      <Sidebar role={resolvedRole} />
      <main className="main-content">
        <Topbar userName={resolvedUserName} />
        <div className="page-content" style={{ backgroundColor: 'var(--color-bg)' }}>
          {children}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
