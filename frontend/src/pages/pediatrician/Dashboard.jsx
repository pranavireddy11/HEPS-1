import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Users, AlertTriangle, Calendar, Activity, TrendingUp, Bell } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';

const Dashboard = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  
  useEffect(() => {
    if (!user?.uid) return;
    
    // Fetch ALL appointments for this pediatrician
    const apptQ = query(collection(db, 'appointments'), where('pediatricianId', '==', user.uid));
    const unsubAppts = onSnapshot(apptQ, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAppointments(data);
    });

    // Fetch Notifications/Alerts
    const notifQ = query(collection(db, 'notifications'), where('userId', '==', user.uid));
    const unsubNotifs = onSnapshot(notifQ, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a,b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setNotifications(data);
    });

    return () => {
      unsubAppts();
      unsubNotifs();
    };
  }, [user]);

  // Derived properties calculations
  const approvedAppts = appointments.filter(a => a.status === 'Approved');
  const uniqueChildIds = [...new Set(approvedAppts.map(a => a.childId))];
  const pendingAppts = appointments.filter(a => a.status === 'Pending').length;
  
  const upcomingAppts = approvedAppts
          .filter(a => new Date(a.date) >= new Date(new Date().setHours(0,0,0,0)))
          .sort((a,b) => new Date(a.date) - new Date(b.date));

  return (
    <DashboardLayout role="pediatrician" userName={user?.username || "Doctor"}>
      
      {/* Welcome Banner */}
      <div style={{ background: 'linear-gradient(135deg, #fbcfe8 0%, #e9d5ff 100%)', borderRadius: '24px', padding: '2.5rem', marginBottom: '2rem', color: '#111827', boxShadow: '0 10px 25px -5px rgba(251, 207, 232, 0.3)' }}>
        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          Welcome, Dr. {user?.username}
        </h1>
        <p style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, color: '#374151' }}>
          You have <strong>{notifications.filter(n => !n.read).length} unseen alerts</strong> and <strong>{upcomingAppts.length} upcoming appointments</strong>.
        </p>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Metric 1 */}
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Total Patients</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>{uniqueChildIds.length}</div>
            <div style={{ color: '#9ca3af', fontSize: '0.8rem' }}>Connected profiles</div>
          </div>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6' }}>
            <Users size={24} />
          </div>
        </div>

        {/* Metric 2 */}
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Action Required</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>{pendingAppts}</div>
            <div style={{ color: '#9ca3af', fontSize: '0.8rem' }}>Pending Requests</div>
          </div>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f9a8d4' }}>
            <AlertTriangle size={24} />
          </div>
        </div>

        {/* Metric 3 */}
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Appointments</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>{upcomingAppts.length}</div>
            <div style={{ color: '#9ca3af', fontSize: '0.8rem' }}>Upcoming schedule</div>
          </div>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0ea5e9' }}>
            <Calendar size={24} />
          </div>
        </div>

        {/* Metric 4 */}
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Network Check</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>On</div>
            <div style={{ color: '#9ca3af', fontSize: '0.8rem' }}>System Status</div>
          </div>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4f46e5' }}>
            <Activity size={24} />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Recent Alerts */}
        <div style={{ gridColumn: 'span 6', background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f3f4f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Bell size={20} color="#f43f5e" />
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827' }}>Recent System Alerts</h3>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '300px', overflowY: 'auto' }}>
            {notifications.length === 0 && <p style={{ color: '#9ca3af' }}>No new notifications.</p>}
            {notifications.slice(0, 5).map(alert => {
               const timeStr = alert.createdAt ? new Date(alert.createdAt.toMillis()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Just now';
               return (
                <div key={alert.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1rem', background: '#faf5ff', borderRadius: '16px', border: '1px solid #f3e8ff' }}>
                   <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <div style={{ width: '40px', height: '40px', background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#f43f5e' }}>
                        <Bell size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.95rem' }}>{alert.title}</div>
                        <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>{alert.message}</div>
                      </div>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                     <span style={{ color: '#9ca3af', fontSize: '0.8rem', background: 'white', padding: '0.2rem 0.5rem', borderRadius: '999px' }}>{timeStr}</span>
                   </div>
                </div>
               );
            })}
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div style={{ gridColumn: 'span 6', background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f3f4f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Calendar size={20} color="#8b5cf6" />
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827' }}>Upcoming Checkups</h3>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '300px', overflowY: 'auto' }}>
             {upcomingAppts.length === 0 && <p style={{ color: '#9ca3af' }}>No upcoming appointments scheduled.</p>}
             {upcomingAppts.map(apt => (
               <div key={apt.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', border: '1px solid #f1f5f9', padding: '1rem', borderRadius: '16px' }}>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                     <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0ea5e9', flexShrink: 0 }}>
                       <Calendar size={20} />
                     </div>
                     <div>
                       <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.95rem' }}>{apt.childName}</div>
                       <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Caregiver ID: {apt.caregiverId.slice(0,4)}...</div>
                     </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: '#0ea5e9', fontSize: '0.9rem' }}>{apt.date}</div>
                    <div style={{ color: '#6b7280', fontSize: '0.8rem', fontWeight: 500 }}>{apt.time}</div>
                  </div>
               </div>
             ))}
          </div>
        </div>

      </div>

      {/* Weekly Summary */}
      <div style={{ background: 'linear-gradient(to right, #f5f3ff, #fdf4ff)', border: '1px solid #ede9fe', padding: '1.5rem 2rem', borderRadius: '24px', display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
         <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6', boxShadow: '0 4px 10px rgba(139, 92, 246, 0.1)' }}>
            <TrendingUp size={24} />
         </div>
         <div>
           <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#111827', marginBottom: '0.25rem', fontWeight: 600 }}>System Summary</h4>
           <p style={{ margin: 0, color: '#4b5563', fontSize: '0.95rem', lineHeight: 1.5 }}>
             You are actively tracking {uniqueChildIds.length} patients. Ensure you check your patient profiles and appointment requests regularly to link with new patients.
           </p>
         </div>
      </div>

    </DashboardLayout>
  );
};

export default Dashboard;
