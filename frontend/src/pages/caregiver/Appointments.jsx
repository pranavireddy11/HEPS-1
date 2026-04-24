import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Plus, User, Clock, MapPin, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';

const Appointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [pediatricians, setPediatricians] = useState([]);
  const [children, setChildren] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [selectedPedId, setSelectedPedId] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  // Fetch data
  useEffect(() => {
    if (!user?.uid) return;

    // Fetch child profiles
    const childrenQuery = query(collection(db, 'children'), where('caregiverId', '==', user.uid));
    const unsubChildren = onSnapshot(childrenQuery, (snap) => {
      setChildren(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Fetch pediatricians (for now, any pediatrician in the DB)
    const pedQuery = query(collection(db, 'users'), where('role', '==', 'pediatrician'));
    const unsubPeds = onSnapshot(pedQuery, (snap) => {
      setPediatricians(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Fetch active appointments
    const apptQuery = query(collection(db, 'appointments'), where('caregiverId', '==', user.uid));
    const unsubAppts = onSnapshot(apptQuery, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a,b) => new Date(b.date) - new Date(a.date));
      setAppointments(data);
    });

    return () => {
      unsubChildren();
      unsubAppts();
      unsubPeds();
    };
  }, [user]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedPedId || !selectedChildId || !date || !time) return;
    setIsSubmitting(true);
    try {
      const ped = pediatricians.find(p => p.id === selectedPedId);
      const child = children.find(c => c.id === selectedChildId);
      
      const apptData = {
        caregiverId: user.uid,
        pediatricianId: selectedPedId,
        pediatricianName: ped.name || ped.username || ped.displayName || (ped.email ? ped.email.split('@')[0] : 'Unknown'),
        childId: selectedChildId,
        childName: child.name,
        date,
        time,
        status: 'Pending',
        createdAt: serverTimestamp()
      };
      
      await addDoc(collection(db, 'appointments'), apptData);

      // Create Notification for Ped
      await addDoc(collection(db, 'notifications'), {
        userId: selectedPedId,
        title: 'New Appointment Request',
        message: `${user.username} has requested an appointment for ${child.name} on ${date} at ${time}.`,
        read: false,
        createdAt: serverTimestamp()
      });

      setIsModalOpen(false);
      setSelectedPedId('');
      setSelectedChildId('');
      setDate('');
      setTime('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusColors = {
    'Pending': { bg: '#fef3c7', text: '#d97706' },
    'Approved': { bg: '#dcfce7', text: '#16a34a' },
    'Rejected': { bg: '#fee2e2', text: '#dc2626' }
  };

  return (
    <DashboardLayout role="caregiver" userName={user?.username}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Appointments</h2>
          <p style={{ color: '#6b7280', margin: 0 }}>Schedule and manage visits</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn" style={{ background: '#fbcfe8', color: '#000000', display: 'flex', gap: '0.5rem', alignItems: 'center', borderRadius: '24px' }}>
          <Plus size={18} /> Book Appointment
        </button>
      </div>

      {/* Appointments List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {appointments.length === 0 ? (
           <p style={{ color: '#9ca3af' }}>No appointments found. Book one to get started!</p>
        ) : appointments.map((appt) => {
          const colors = statusColors[appt.status] || statusColors['Pending'];
          return (
            <div key={appt.id} style={{ 
              background: 'white', borderRadius: '24px', padding: '1.5rem', 
              display: 'flex', alignItems: 'flex-start', gap: '1.5rem',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6' }}>
                <User size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#111827' }}>Dr. {appt.pediatricianName}</h3>
                  <span style={{ 
                    background: colors.bg, color: colors.text, 
                    padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 
                  }}>
                    {appt.status}
                  </span>
                </div>
                <div style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '1rem' }}>Pediatric Specialist</div>
                <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.85rem', color: '#9ca3af' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                     <Clock size={14} /> {appt.date} at {appt.time}
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                     <MapPin size={14} /> For {appt.childName}
                   </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Booking Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', padding: '2rem', borderRadius: '24px', width: '90%', maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Book New Appointment</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#6b7280" /></button>
            </div>
            
            <form onSubmit={handleBook}>
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Select Pediatrician</label>
                <select className="input-control" value={selectedPedId} onChange={e => setSelectedPedId(e.target.value)} required>
                  <option value="">-- Choose Pediatrician --</option>
                  {pediatricians.map(p => {
                    const pName = p.name || p.username || p.displayName || (p.email ? p.email.split('@')[0] : 'Unknown');
                    return <option key={p.id} value={p.id}>Dr. {pName}</option>;
                  })}
                </select>
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Select Child</label>
                <select className="input-control" value={selectedChildId} onChange={e => setSelectedChildId(e.target.value)} required>
                  <option value="">-- Choose Child Profile --</option>
                  {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                <div className="input-group">
                  <label className="input-label">Date</label>
                  <input type="date" className="input-control" value={date} onChange={e => setDate(e.target.value)} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Time</label>
                  <input type="time" className="input-control" value={time} onChange={e => setTime(e.target.value)} required />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline" style={{ borderRadius: '999px' }}>Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn btn-primary" style={{ borderRadius: '999px', background: '#fbcfe8', color: '#000000' }}>
                  {isSubmitting ? 'Requesting...' : 'Request Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
};

export default Appointments;
