import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Pencil, AlertTriangle, UserPlus, X, User } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';

const ChildProfiles = () => {
  const { user } = useAuth();
  const [childrenData, setChildrenData] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newChild, setNewChild] = useState({ name: '', age: '', gender: 'Female', height: '', weight: '', diet: 'No restrictions', allergies: '' });

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'children'), where('caregiverId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setChildrenData(data);
    });
    return () => unsubscribe();
  }, [user]);

  const handleAddChild = async (e) => {
    e.preventDefault();
    if (!newChild.name) return;
    
    try {
      await addDoc(collection(db, 'children'), {
        ...newChild,
        caregiverId: user.uid,
        status: 'On Track',
        statusColor: '#f3f4f6',
        statusTextColor: '#6b7280',
        avatarBg: '#fce7f3',
        emoji: '👤',
        createdAt: serverTimestamp()
      });
      setIsAdding(false);
      setNewChild({ name: '', age: '', gender: 'Female', height: '', weight: '', diet: 'No restrictions', allergies: '' });
    } catch (err) {
      console.error("Error adding child", err);
    }
  };

  return (
    <DashboardLayout role="caregiver" userName={user?.username || "Caregiver"}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Child Profiles</h2>
          <p style={{ color: '#6b7280', margin: 0 }}>Manage and track your children's health</p>
        </div>
        <button className="btn" onClick={() => setIsAdding(true)} style={{ background: '#fbcfe8', color: '#000000', display: 'flex', gap: '0.5rem', alignItems: 'center', borderRadius: '24px' }}>
          <UserPlus size={18} />
          Add Child
        </button>
      </div>

      {isAdding && (
        <div style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-md)', position: 'relative' }}>
          <button onClick={() => setIsAdding(false)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20}/></button>
          <h3 style={{ marginTop: 0 }}>Add New Child</h3>
          <form onSubmit={handleAddChild} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="input-group"><label className="input-label">Name</label><input type="text" className="input-control" value={newChild.name} onChange={e => setNewChild({...newChild, name: e.target.value})} required/></div>
            <div className="input-group"><label className="input-label">Age (e.g. 5 years)</label><input type="text" className="input-control" value={newChild.age} onChange={e => setNewChild({...newChild, age: e.target.value})} required/></div>
            <div className="input-group"><label className="input-label">Gender</label><select className="input-control" value={newChild.gender} onChange={e => setNewChild({...newChild, gender: e.target.value})}><option>Female</option><option>Male</option></select></div>
            <div className="input-group"><label className="input-label">Height (cm)</label><input type="text" className="input-control" value={newChild.height} onChange={e => setNewChild({...newChild, height: e.target.value})}/></div>
            <div className="input-group"><label className="input-label">Weight (kg)</label><input type="text" className="input-control" value={newChild.weight} onChange={e => setNewChild({...newChild, weight: e.target.value})}/></div>
            <div className="input-group"><label className="input-label">Diet</label><input type="text" className="input-control" value={newChild.diet} onChange={e => setNewChild({...newChild, diet: e.target.value})}/></div>
            <div className="input-group" style={{ gridColumn: 'span 2' }}><label className="input-label">Allergies</label><input type="text" className="input-control" value={newChild.allergies} onChange={e => setNewChild({...newChild, allergies: e.target.value})} placeholder="e.g. Peanuts, Dairy"/></div>
            <button type="submit" className="btn btn-primary" style={{ gridColumn: 'span 2' }}>Save Profile</button>
          </form>
        </div>
      )}

      {childrenData.length === 0 && !isAdding && (
         <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-light)', background: 'white', borderRadius: '16px' }}>
           <p>No child profiles found. Click "Add Child" to get started.</p>
         </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {childrenData.map((child) => (
          <div key={child.id} style={{ 
            background: 'white', borderRadius: '16px', padding: '1.5rem', display: 'flex', alignItems: 'flex-start',
            gap: '1.5rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)', position: 'relative'
          }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: child.gender?.toLowerCase() === 'male' ? '#bfdbfe' : '#f5d0fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={32} color={child.gender?.toLowerCase() === 'male' ? '#1e3a8a' : '#701a75'} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827' }}>{child.name}</h3>
                <span style={{ background: child.statusColor || '#f3f4f6', color: child.statusTextColor || '#6b7280', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>
                  {child.status || 'On Track'}
                </span>
              </div>
              <div style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                {child.age} • {child.gender}
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem', color: '#374151', marginBottom: child.allergies ? '0.75rem' : '0' }}>
                 {child.height && <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>📏 {child.height}</div>}
                 {child.weight && <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>⚖️ {child.weight}</div>}
                 {child.diet && <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>🥦 {child.diet}</div>}
              </div>
              {child.allergies && (
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444', fontSize: '0.9rem' }}>
                   <AlertTriangle size={16} /> Allergies: {child.allergies}
                 </div>
              )}
            </div>
            <button style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '0.5rem' }}>
               <Pencil size={20} />
            </button>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default ChildProfiles;
