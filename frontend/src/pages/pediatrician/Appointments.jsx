import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Check, X, RefreshCw, Calendar as CalendarIcon, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';

const Appointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    if (!user?.uid) return;
    const apptQuery = query(collection(db, 'appointments'), where('pediatricianId', '==', user.uid));
    const unsub = onSnapshot(apptQuery, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a,b) => new Date(b.date) - new Date(a.date));
      setAppointments(data);
    });
    return () => unsub();
  }, [user]);

  const handleUpdateStatus = async (apptId, status, caregiverId, date, time) => {
    setProcessingId(apptId);
    try {
      await updateDoc(doc(db, 'appointments', apptId), { status });
      
      // Notify Caregiver
      await addDoc(collection(db, 'notifications'), {
        userId: caregiverId,
        title: 'Appointment Update',
        message: `Your appointment on ${date} at ${time} has been ${status.toLowerCase()} by Dr. ${user.name || user.username}.`,
        read: false,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error(err);
      alert('Failed to update appointment. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const statusColors = {
    'Pending': { bg: '#fef3c7', text: '#d97706' },
    'Approved': { bg: '#fce7f3', text: '#000000' }, // Changed to pink scheme
    'Rejected': { bg: '#fee2e2', text: '#dc2626' }
  };

  return (
    <DashboardLayout role="pediatrician" userName={user?.username}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Appointment Requests</h2>
          <p style={{ color: '#6b7280', margin: 0 }}>Accept, reject, or reschedule patient appointments</p>
        </div>
      </div>

      {/* Requests List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {appointments.length === 0 ? (
           <div style={{ padding: '3rem', textAlign: 'center', background: 'white', borderRadius: '24px' }}>
             <CalendarIcon size={48} color="#9ca3af" style={{ marginBottom: '1rem' }} />
             <p style={{ color: '#6b7280', margin: 0 }}>No appointments requested yet.</p>
           </div>
        ) : appointments.map((appt) => {
          const colors = statusColors[appt.status] || statusColors['Pending'];
          return (
            <div key={appt.id} style={{ 
              background: 'white', 
              borderRadius: '24px', 
              padding: '1.5rem', 
              display: 'flex', 
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            }}>
               
               <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6' }}>
                    <User size={28} />
                  </div>

                  <div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#111827' }}>{appt.childName}</h3>
                        <span style={{ background: colors.bg, color: colors.text, padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>
                          {appt.status}
                        </span>
                     </div>

                     <div style={{ color: '#6b7280', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                       Consultation Checkup
                     </div>

                     <div style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                       🕒 {appt.date} at {appt.time}
                     </div>
                  </div>
               </div>

               {appt.status === 'Pending' && (
                 <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                   <button 
                     onClick={() => handleUpdateStatus(appt.id, 'Approved', appt.caregiverId, appt.date, appt.time)}
                     disabled={processingId === appt.id}
                     className="btn" style={{ background: '#fce7f3', color: '#000000', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '999px', fontSize: '0.85rem', opacity: processingId === appt.id ? 0.5 : 1 }}
                   >
                      <Check size={16} /> {processingId === appt.id ? 'Saving...' : 'Accept'}
                   </button>
                   <button 
                     onClick={() => handleUpdateStatus(appt.id, 'Rejected', appt.caregiverId, appt.date, appt.time)}
                     disabled={processingId === appt.id}
                     className="btn" style={{ background: '#f3f4f6', color: '#4b5563', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '999px', fontSize: '0.85rem', opacity: processingId === appt.id ? 0.5 : 1 }}
                   >
                      <X size={16} /> Reject
                   </button>
                 </div>
               )}

            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default Appointments;
