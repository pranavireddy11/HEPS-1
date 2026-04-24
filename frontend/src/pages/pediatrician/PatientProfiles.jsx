import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Search, Filter, MoreVertical, FileText, Activity, AlertCircle, User, AlertTriangle } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../hooks/useAuth';

const PatientProfiles = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [approvedChildIds, setApprovedChildIds] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;
    
    // First, find all approved appointments for this pediatrician to see which children they have access to
    const apptQ = query(collection(db, 'appointments'), where('pediatricianId', '==', user.uid), where('status', '==', 'Approved'));
    const unsubAppt = onSnapshot(apptQ, (snap) => {
      const ids = snap.docs.map(doc => doc.data().childId);
      setApprovedChildIds([...new Set(ids)]);
    });

    // We can query all children and filter manually if the DB is small, or use `in` operator (up to 10). Let's filter locally for simplicity.
    const q = query(collection(db, 'children'));
    const unsubChildren = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setPatients(data);
    });
    
    return () => {
      unsubAppt();
      unsubChildren();
    };
  }, [user]);

  // Filter patients based on access and search term
  const filteredPatients = patients
    .filter(p => approvedChildIds.includes(p.id))
    .filter(p => p.name?.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <DashboardLayout role="pediatrician" userName={user?.username}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Patient Profiles</h2>
          <p style={{ color: '#6b7280', margin: 0 }}>View and manage connected patients</p>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative' }}>
             <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
             <input type="text" placeholder="Search patients..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="input-control" style={{ paddingLeft: '2.5rem', width: '250px' }} />
          </div>
          <button className="btn btn-outline" style={{ padding: '0.75rem', background: 'white' }}>
            <Filter size={18} />
          </button>
        </div>
      </div>

      {filteredPatients.length === 0 ? (
         <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-light)', background: 'white', borderRadius: '24px' }}>
           <p>No accessible patients found. Make sure you accept Caregiver appointment requests in the Appointments tab to link their child profile.</p>
         </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {filteredPatients.map(patient => (
            <div key={patient.id} style={{ background: 'white', borderRadius: '24px', padding: '1.5rem', boxShadow: 'var(--shadow-sm)', transition: 'var(--transition)' }} className="card-hover">
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: patient.gender?.toLowerCase() === 'male' ? '#bfdbfe' : '#f5d0fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={32} color={patient.gender?.toLowerCase() === 'male' ? '#1e3a8a' : '#701a75'} />
                  </div>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }}>
                    <MoreVertical size={20} />
                  </button>
               </div>
               
               <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', color: '#111827' }}>{patient.name}</h3>
               <p style={{ margin: '0 0 1rem 0', color: '#6b7280', fontSize: '0.9rem' }}>{patient.age} • {patient.gender}</p>

               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ background: '#f9fafb', padding: '0.75rem', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.25rem' }}>Weight</div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>{patient.weight || '--'} kg</div>
                  </div>
                  <div style={{ background: '#f9fafb', padding: '0.75rem', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.25rem' }}>Height</div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>{patient.height || '--'} cm</div>
                  </div>
               </div>

               {patient.allergies && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d97706', fontSize: '0.85rem', marginBottom: '1rem' }}>
                    <AlertTriangle size={14} /> Allergies: {patient.allergies}
                  </div>
               )}

               <div style={{ display: 'flex', gap: '0.5rem' }}>
                 <button className="btn" style={{ flex: 1, background: '#f5f3ff', color: '#8b5cf6', fontSize: '0.85rem', padding: '0.5rem' }}>
                   <FileText size={16} style={{ marginRight: '0.25rem' }} /> History
                 </button>
                 <button className="btn" style={{ flex: 1, background: '#fce7f3', color: '#000000', fontSize: '0.85rem', padding: '0.5rem' }}>
                   <Activity size={16} style={{ marginRight: '0.25rem' }} /> Vitals
                 </button>
               </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default PatientProfiles;
