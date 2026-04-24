import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Calendar as CalendarIcon, Star } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';

const PediatricianDirectory = () => {
  const [pediatricians, setPediatricians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    let unsubscribe;
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'pediatrician'));
      unsubscribe = onSnapshot(q, (querySnapshot) => {
        const peds = [];
        querySnapshot.forEach((doc) => {
          peds.push({ id: doc.id, ...doc.data() });
        });
        setPediatricians(peds);
        setLoading(false);
      }, (err) => {
        console.error("Error fetching pediatricians:", err);
        setError("Failed to load directory.");
        setLoading(false);
      });
    } catch (err) {
      console.error(err);
      setError("Failed to initialize directory");
      setLoading(false);
    }
    
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleMessage = async (pediatricianId) => {
    try {
      navigate(`/caregiver/messages?to=${pediatricianId}`);
    } catch (err) {
      console.error("Error starting message:", err);
    }
  };

  const handleBook = () => {
    navigate('/caregiver/appointments');
  };

  return (
    <DashboardLayout role="caregiver" userName={user?.name || user?.username}>
      <div style={{ padding: '0 1rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, #fbcfe8 0%, #f5e9e2 100%)', padding: '2.5rem', borderRadius: '24px', boxShadow: '0 10px 25px -5px rgba(251, 207, 232, 0.4)' }}>
          <h1 style={{ margin: 0, fontSize: '2.2rem', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            Pediatrician Directory 🩺
          </h1>
          <p style={{ margin: '0.5rem 0 0 0', color: '#4b5563', fontSize: '1.1rem', maxWidth: '600px' }}>
            Find and connect with verified pediatricians. Book appointments and ask questions to ensure your child's health is on track.
          </p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <div className="loader" style={{ borderColor: '#fbcfe8', borderTopColor: 'transparent' }}></div>
          </div>
        ) : error ? (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '1.5rem', borderRadius: '16px', textAlign: 'center' }}>
            {error}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '2rem', paddingBottom: '2rem' }}>
            {pediatricians.map((ped) => {
              const pedName = ped.name || ped.username || ped.displayName || ped.email?.split('@')[0] || "Unknown";
              const initial = pedName.charAt(0).toUpperCase();

              return (
                <div key={ped.id} style={{ 
                  background: 'rgba(255, 255, 255, 0.7)', 
                  backdropFilter: 'blur(12px)',
                  borderRadius: '24px', 
                  padding: '2rem', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '1.5rem',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.6)',
                  transition: 'transform 0.2s ease, boxShadow 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 12px 40px rgba(251, 207, 232, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.05)';
                }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                    <div style={{ 
                      width: '70px', height: '70px', borderRadius: '24px', 
                      background: 'linear-gradient(135deg, #fbcfe8 0%, #e9d5ff 100%)', 
                      color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                      fontSize: '2rem', fontWeight: 'bold', boxShadow: '0 4px 10px rgba(233, 213, 255, 0.5)',
                      transform: 'rotate(-5deg)'
                    }}>
                      <div style={{ transform: 'rotate(5deg)' }}>{initial}</div>
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700, color: '#111827' }}>Dr. {pedName}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem' }}>
                        <Star size={14} color="#fbbf24" fill="#fbbf24" />
                        <Star size={14} color="#fbbf24" fill="#fbbf24" />
                        <Star size={14} color="#fbbf24" fill="#fbbf24" />
                        <Star size={14} color="#fbbf24" fill="#fbbf24" />
                        <Star size={14} color="#fbbf24" fill="#fbbf24" />
                        <span style={{ fontSize: '0.8rem', color: '#6b7280', marginLeft: '0.25rem' }}>(New)</span>
                      </div>
                      <p style={{ margin: '0.25rem 0 0 0', color: '#6b7280', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        🏥 General Pediatrics
                      </p>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
                    <button 
                      onClick={() => handleMessage(ped.id)}
                      style={{ 
                        flex: 1, padding: '0.8rem', borderRadius: '16px', border: 'none',
                        background: '#f5e9e2', color: '#000', fontWeight: 600,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        cursor: 'pointer', transition: 'background 0.2s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#eaddd5'}
                      onMouseLeave={e => e.currentTarget.style.background = '#f5e9e2'}
                    >
                      <MessageSquare size={18} />
                      Chat
                    </button>
                    <button 
                      onClick={handleBook}
                      style={{ 
                        flex: 1, padding: '0.8rem', borderRadius: '16px', border: 'none',
                        background: '#fbcfe8', color: '#000', fontWeight: 600,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        cursor: 'pointer', transition: 'background 0.2s', boxShadow: '0 4px 10px rgba(251, 207, 232, 0.4)'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f9a8d4'}
                      onMouseLeave={e => e.currentTarget.style.background = '#fbcfe8'}
                    >
                      <CalendarIcon size={18} />
                      Book
                    </button>
                  </div>
                </div>
              );
            })}
            {pediatricians.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem', color: '#9ca3af', background: 'white', borderRadius: '24px', border: '2px dashed #e5e7eb' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👩‍⚕️</div>
                <h3 style={{ margin: '0 0 0.5rem 0', color: '#4b5563' }}>No Pediatricians Found</h3>
                <p style={{ margin: 0 }}>There are currently no pediatricians registered on the platform.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PediatricianDirectory;
