import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { User, Lock, Mail, Phone, MapPin, Loader2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Profile = () => {
  const { user } = useAuth();
  const role = user?.role || 'caregiver';
  const [childrenCount, setChildrenCount] = useState(0);
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (role !== 'caregiver' || !user?.uid) return;
    const q = query(collection(db, 'children'), where('caregiverId', '==', user.uid));
    const unsub = onSnapshot(q, snap => {
      setChildrenCount(snap.docs.length);
    });
    return () => unsub();
  }, [user, role]);

  useEffect(() => {
    if (!user?.uid) return;
    // Fetch user profile data
    const fetchProfile = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setFormData({
            fullName: data.username || user.username || '',
            email: data.email || user.email || '',
            phone: data.phone || '',
            address: data.address || ''
          });
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
      }
    };
    fetchProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user?.uid) return;
    setIsSaving(true);
    setMessage('');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        username: formData.fullName,
        phone: formData.phone,
        address: formData.address
      });
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout role={role} userName={user?.username || 'User'}>
      
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Profile Settings</h2>
        <p style={{ color: '#6b7280', margin: 0 }}>Manage your account details</p>
      </div>

      <div style={{ background: 'white', borderRadius: '24px', padding: '2rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', maxWidth: '800px' }}>
        
        {/* Profile Card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2.5rem' }}>
          <div style={{ width: 80, height: 80, borderRadius: '20px', background: '#fbcfe8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={36} color="#9d174d" />
          </div>
          <div>
            <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.5rem', color: '#111827' }}>
              {formData.fullName || user?.username || 'Sarah Johnson'}
            </h3>
            <div style={{ color: '#6b7280', fontSize: '0.95rem', marginBottom: '0.75rem' }}>
              {role === 'caregiver' ? `Caregiver • ${childrenCount} child${childrenCount === 1 ? '' : 'ren'}` : 'Pediatrician'}
            </div>
            <button className="btn btn-outline" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
              Change Photo
            </button>
          </div>
        </div>

        {/* Form Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2.5rem' }}>
          
          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <User size={16} /> Full Name
            </label>
            <input 
              type="text" 
              className="input-control" 
              value={formData.fullName} 
              onChange={e => setFormData({...formData, fullName: e.target.value})}
              style={{ borderRadius: '12px' }} 
            />
          </div>

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Mail size={16} /> Email
            </label>
            <input 
              type="email" 
              className="input-control" 
              value={formData.email} 
              disabled
              style={{ borderRadius: '12px', background: '#f3f4f6' }} 
            />
          </div>

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Phone size={16} /> Phone
            </label>
            <input 
              type="tel" 
              className="input-control" 
              value={formData.phone} 
              onChange={e => setFormData({...formData, phone: e.target.value})}
              placeholder="+1 555-0456" 
              style={{ borderRadius: '12px' }} 
            />
          </div>

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <MapPin size={16} /> Address
            </label>
            <input 
              type="text" 
              className="input-control" 
              value={formData.address} 
              onChange={e => setFormData({...formData, address: e.target.value})}
              placeholder="456 Family Ave, Springfield" 
              style={{ borderRadius: '12px' }} 
            />
          </div>
          
        </div>

        {/* Security Section */}
        <div style={{ background: '#f9fafb', borderRadius: '16px', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
           <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
             <Lock size={20} color="#8b5cf6" />
             <div>
               <div style={{ fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>Security</div>
               <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Password</div>
             </div>
           </div>
           <button className="btn btn-outline" style={{ background: 'white' }}>
             Change Password
           </button>
        </div>

        {/* Action Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem' }}>
          {message && <span style={{ color: message.includes('Failed') ? '#dc2626' : '#10b981', fontSize: '0.9rem' }}>{message}</span>}
          <button 
            className="btn btn-primary" 
            onClick={handleSave}
            disabled={isSaving}
            style={{ padding: '0.75rem 2rem', borderRadius: '999px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : null}
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Profile;
