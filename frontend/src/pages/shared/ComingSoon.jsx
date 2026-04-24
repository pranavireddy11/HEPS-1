import React from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';

const ComingSoon = ({ title, description }) => {
  return (
    <DashboardLayout>
      <section className="status-screen status-screen--page">
        <div className="status-card">
          <span className="status-chip">In Progress</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </section>
    </DashboardLayout>
  );
};

export default ComingSoon;
