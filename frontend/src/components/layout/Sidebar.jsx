import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Calendar, LogOut, MessageSquare, ClipboardList, Utensils, BarChart, Bell, Apple, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = ({ role }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const caregiverLinks = [
    { name: 'Dashboard', path: '/caregiver/dashboard', icon: LayoutDashboard },
    { name: 'Child Profiles', path: '/caregiver/children', icon: Users },
    { name: 'Meal Logging', path: '/caregiver/meal-logging', icon: ClipboardList },
    { name: 'Meal Plans', path: '/caregiver/meal-plans', icon: Utensils },
    { name: 'Analytics', path: '/caregiver/analytics', icon: BarChart },
    { name: 'Appointments', path: '/caregiver/appointments', icon: Calendar },
  ];

  const pediatricianLinks = [
    { name: 'Dashboard', path: '/pediatrician/dashboard', icon: LayoutDashboard },
    { name: 'Patient Profiles', path: '/pediatrician/patients', icon: Users },
    { name: 'Nutrition Monitor', path: '/pediatrician/nutrition', icon: Apple },
    { name: 'Appointments', path: '/pediatrician/appointments', icon: Calendar },
    { name: 'Analytics', path: '/pediatrician/analytics', icon: BarChart },
  ];

  const communicationLinks = role === 'caregiver' ? [
    { name: 'Directory', path: '/caregiver/directory', icon: Users },
    { name: 'Messages', path: `/caregiver/messages`, icon: MessageSquare },
    { name: 'Profile', path: `/caregiver/profile`, icon: UserIcon },
  ] : [
    { name: 'Messages', path: `/pediatrician/messages`, icon: MessageSquare },
    { name: 'Profile', path: `/pediatrician/profile`, icon: UserIcon },
  ];

  const links = role === 'caregiver' ? caregiverLinks : pediatricianLinks;
  const roleDisplay = role === 'caregiver' ? 'Caregiver' : 'Pediatrician';
  const roleColor = role === 'caregiver' ? '#fbcfe8' : '#e9d5ff'; // pastel pink for caregiver, pastel lavender for pediatrician

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: roleColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000000', fontWeight: 'bold', fontSize: '1.2rem' }}>H</div>
        <div>
          <h2 style={{ margin: 0, color: '#111827', fontSize: '1.2rem' }}>HEPS</h2>
          <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
            {role === 'caregiver' ? 'Healthy Eating' : 'Doctor Panel'}
          </span>
        </div>
      </div>

      {/* Role Pill */}
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'center' }}>
         <div style={{ background: '#f5f3ff', color: roleColor, padding: '0.3rem 1.5rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
           {role !== 'caregiver' && <span style={{ fontSize: '1rem' }}>MD</span>} {roleDisplay}
         </div>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9ca3af', letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '0.5rem' }}>MENU</span>
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.6rem 1rem',
              borderRadius: '12px',
              color: isActive ? roleColor : '#6b7280',
              background: isActive ? '#f5f3ff' : 'transparent',
              fontWeight: isActive ? 600 : 500,
              transition: 'var(--transition)',
              textDecoration: 'none'
            })}
          >
            <link.icon size={18} />
            {link.name}
          </NavLink>
        ))}

        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9ca3af', letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '1.5rem' }}>AI INSIGHTS</span>
        <NavLink
            to={`/${role}/health-insights`}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.6rem 1rem',
              borderRadius: '12px',
              color: isActive ? roleColor : '#6b7280',
              background: isActive ? '#f5f3ff' : 'transparent',
              fontWeight: isActive ? 600 : 500,
              transition: 'var(--transition)',
              textDecoration: 'none'
            })}
          >
            <span style={{ color: roleColor, display: 'flex' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.3 10.3c2.7-2.7 7.1-2.7 9.8 0l1.4 1.4c2.7 2.7 2.7 7.1 0 9.8s-7.1 2.7-9.8 0-2.7-7.1 0-9.8M10 2l-2 4-4 2 4 2 2 4 2-4 4-2-4-2z"/></svg></span>
            Health Insights
        </NavLink>

        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9ca3af', letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '1.5rem' }}>COMMUNICATION</span>
        {communicationLinks.map((link) => (
           <NavLink
            key={link.path}
            to={link.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.6rem 1rem',
              borderRadius: '12px',
              color: isActive ? roleColor : '#6b7280',
              background: isActive ? '#f5f3ff' : 'transparent',
              fontWeight: isActive ? 600 : 500,
              transition: 'var(--transition)',
              textDecoration: 'none'
            })}
          >
            <link.icon size={18} />
            {link.name}
          </NavLink>
        ))}
      </div>

      {role === 'caregiver' && (
        <div style={{ marginTop: 'auto', paddingTop: '2rem' }}>
          <button onClick={handleLogout} style={{ width: '100%', background: 'transparent', border: '1px solid #e5e7eb', color: '#4b5563', display: 'flex', gap: '0.75rem', justifyContent: 'center', alignItems: 'center', padding: '0.6rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 500 }}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
