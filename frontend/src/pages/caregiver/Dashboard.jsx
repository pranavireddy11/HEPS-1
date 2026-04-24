import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Droplets, Apple, TrendingUp, Calendar, CheckCircle, Clock, User } from 'lucide-react';
import { collection, query, where, onSnapshot, doc, setDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

const CaregiverDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  
  const [todaysLogCount, setTodaysLogCount] = useState(0);
  const [waterIntake, setWaterIntake] = useState(0);
  const [appointmentsCount, setAppointmentsCount] = useState(0);
  const [todaysMeals, setTodaysMeals] = useState([]);
  
  const maxWater = 8; // Glasses

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'children'), where('caregiverId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setChildren(data);
      if (data.length > 0 && !selectedChildId) {
        setSelectedChildId(data[0].id);
      }
    });
    return () => unsubscribe();
  }, [user, selectedChildId]);

  const activeChild = children.find(c => c.id === selectedChildId);

  useEffect(() => {
    if (!activeChild) return;
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Fetch Meals
    const mealsQ = query(collection(db, 'meals'), where('childId', '==', activeChild.id));
    const unsubMeals = onSnapshot(mealsQ, (snap) => {
       let count = 0;
       const logs = [];
       snap.forEach(doc => {
         const m = doc.data();
         if (m.createdAt) {
            const logDate = m.createdAt.toDate ? m.createdAt.toDate() : new Date(m.createdAt);
            if (logDate >= today) {
              count++;
              logs.push(m);
            }
         } else {
            count++;
            logs.push(m);
         }
       });
       setTodaysLogCount(count);
       setTodaysMeals(logs);
    });
    
    // Fetch Water
    const dateString = new Date().toISOString().split('T')[0];
    const waterRef = doc(db, 'waterLogs', `${activeChild.id}_${dateString}`);
    const unsubWater = onSnapshot(waterRef, (docSnap) => {
      if (docSnap.exists()) {
        setWaterIntake(docSnap.data().amount || 0); // Storing glasses (0-8)
      } else {
        setWaterIntake(0);
      }
    });

    // Fetch Appointments
    const apptQ = query(collection(db, 'appointments'), where('childId', '==', activeChild.id));
    const unsubAppts = onSnapshot(apptQ, (snap) => {
       let count = 0;
       snap.forEach(doc => {
          const a = doc.data();
          if (new Date(a.date) >= today) count++;
       });
       setAppointmentsCount(count);
    });
    
    return () => {
      unsubMeals();
      unsubWater();
      unsubAppts();
    };
  }, [activeChild]);

  const handleWaterClick = async (index) => {
    if (!activeChild) return;
    const newAmount = index + 1;
    const dateString = new Date().toISOString().split('T')[0];
    const waterRef = doc(db, 'waterLogs', `${activeChild.id}_${dateString}`);
    await setDoc(waterRef, { amount: newAmount === waterIntake ? index : newAmount, childId: activeChild.id, date: dateString }, { merge: true });

    if (newAmount > waterIntake) {
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title: 'Water Logged',
        message: `Successfully logged water for ${activeChild.name}. Total: ${newAmount} glasses today.`,
        read: false,
        createdAt: serverTimestamp()
      });
    }
  };

  const getMealStatus = (type) => {
    // Basic hardcoded display logic for the design requirements
    const typeLower = type.toLowerCase();
    const isLogged = todaysMeals.some(m => m.mealType?.toLowerCase() === typeLower || m.food?.toLowerCase().includes(typeLower));
    
    if (typeLower === 'breakfast') return { time: '8:00 AM', status: isLogged ? 'done' : 'pending', bg: '#fef3c7', icon: '🥣' };
    if (typeLower === 'lunch') return { time: '12:30 PM', status: isLogged ? 'done' : 'pending', bg: '#dcfce7', icon: '🥗' };
    if (typeLower === 'snack') return { time: '3:30 PM', status: isLogged ? 'done' : 'pending', bg: '#ffedd5', icon: '🍎' };
    if (typeLower === 'dinner') return { time: '7:00 PM', status: isLogged ? 'done' : 'pending', bg: '#f3e8ff', icon: '🍝' };
    return { time: '--:--', status: 'pending', bg: '#f3f4f6', icon: '🍽️' };
  };

  const mealsList = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

  return (
    <DashboardLayout role="caregiver" userName={user?.username || "Caregiver"}>
      <div style={{ padding: '0 1rem', maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Welcome Card */}
        <div style={{ marginBottom: '1rem', background: 'linear-gradient(135deg, #fbcfe8 0%, #f5e9e2 100%)', padding: '2rem', borderRadius: '24px', boxShadow: '0 10px 25px -5px rgba(251, 207, 232, 0.4)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '2rem', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              Welcome to HEPS ✨
            </h1>
            <p style={{ margin: '0.5rem 0 0 0', color: '#4b5563', fontSize: '1.05rem', maxWidth: '600px' }}>
              Track {activeChild ? activeChild.name + "'s" : "your child's"} health, nutrition, and well-being every day! Let's make today a healthy day.
            </p>
          </div>
          {/* Decorative cute elements */}
          <div style={{ position: 'absolute', top: '-10px', right: '5%', fontSize: '4rem', opacity: 0.2, transform: 'rotate(15deg)' }}>🌈</div>
          <div style={{ position: 'absolute', bottom: '-15px', right: '15%', fontSize: '3rem', opacity: 0.2, transform: 'rotate(-15deg)' }}>🧸</div>
        </div>

        {/* Header */}
        <div className="page-header" style={{ marginBottom: '-1rem' }}>
          <h2 style={{ fontSize: '1.5rem', margin: 0, color: '#111827' }}>Dashboard Overview</h2>
        </div>

        {/* Viewing Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#111827', fontWeight: 600 }}>Viewing</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {children.map(child => (
              <div 
                key={child.id} 
                onClick={() => setSelectedChildId(child.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.5rem 1rem', borderRadius: '999px', cursor: 'pointer',
                  background: selectedChildId === child.id ? (child.gender === 'male' ? '#dbeafe' : '#fae8ff') : '#f3f4f6',
                  color: selectedChildId === child.id ? (child.gender === 'male' ? '#1e40af' : '#86198f') : '#4b5563',
                  fontWeight: selectedChildId === child.id ? 600 : 500,
                  transition: 'all 0.2s', boxShadow: selectedChildId === child.id ? '0 4px 10px rgba(0,0,0,0.05)' : 'none'
                }}
              >
                <div style={{ 
                  width: 32, height: 32, borderRadius: '50%', 
                  background: child.gender === 'male' ? '#bfdbfe' : '#f5d0fe', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center' 
                }}>
                  <User size={16} color={child.gender === 'male' ? '#1e3a8a' : '#701a75'} />
                </div>
                {selectedChildId === child.id ? child.name : ''}
              </div>
            ))}
            {children.length === 0 && (
              <div style={{ color: '#9ca3af', fontStyle: 'italic' }}>No profiles available</div>
            )}
          </div>
        </div>

        {/* 4 Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
          
          <div style={{ background: 'white', padding: '1.5rem 2rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', border: '1px solid #f9fafb' }}>
            <div>
              <div style={{ color: '#6b7280', fontSize: '1rem', marginBottom: '0.5rem' }}>Meals Logged</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{todaysLogCount}</div>
              <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.5rem' }}>of 4 per day</div>
            </div>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#db2777' }}>
              <Apple size={28} />
            </div>
          </div>

          <div style={{ background: 'white', padding: '1.5rem 2rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', border: '1px solid #f9fafb' }}>
            <div>
              <div style={{ color: '#6b7280', fontSize: '1rem', marginBottom: '0.5rem' }}>Water Intake</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{waterIntake}</div>
              <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.5rem' }}>of 8 glasses</div>
            </div>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4f46e5' }}>
              <Droplets size={28} />
            </div>
          </div>

          <div style={{ background: 'white', padding: '1.5rem 2rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', border: '1px solid #f9fafb' }}>
            <div>
              <div style={{ color: '#6b7280', fontSize: '1rem', marginBottom: '0.5rem' }}>Nutrition Score</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>82</div>
              <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.5rem' }}>Great progress!</div>
            </div>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#ffedd5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ea580c' }}>
              <TrendingUp size={28} />
            </div>
          </div>

          <div style={{ background: 'white', padding: '1.5rem 2rem', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', border: '1px solid #f9fafb' }}>
            <div>
              <div style={{ color: '#6b7280', fontSize: '1rem', marginBottom: '0.5rem' }}>Appointments</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{appointmentsCount}</div>
              <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.5rem' }}>This week</div>
            </div>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0ea5e9' }}>
              <Calendar size={28} />
            </div>
          </div>

        </div>

        {/* Bottom Section */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          
          {/* Today's Meals */}
          <div style={{ background: 'white', borderRadius: '24px', padding: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f9fafb' }}>
            <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.2rem', color: '#111827' }}>Today's Meals</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {mealsList.map(type => {
                const { time, status, bg, icon } = getMealStatus(type);
                return (
                  <div key={type} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderRadius: '16px', background: '#fafaf9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                      <div style={{ width: 48, height: 48, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                        {icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#111827', fontSize: '1.05rem', marginBottom: '0.2rem' }}>{type}</div>
                        <div style={{ color: '#9ca3af', fontSize: '0.85rem' }}>{time}</div>
                      </div>
                    </div>
                    <div>
                      {status === 'done' ? (
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a855f7' }}>
                          <CheckCircle size={18} />
                        </div>
                      ) : (
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
                          <Clock size={18} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Water Intake */}
          <div style={{ background: 'white', borderRadius: '24px', padding: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.02)', border: '1px solid #f9fafb', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827' }}>Water Intake</h3>
              <Droplets size={20} color="#3b82f6" />
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center', margin: 'auto 0' }}>
              {Array.from({ length: 8 }).map((_, i) => (
                <div 
                  key={i}
                  onClick={() => handleWaterClick(i)}
                  style={{ 
                    width: '38px', height: '60px', borderRadius: '20px', cursor: 'pointer', transition: 'all 0.2s',
                    background: i < waterIntake ? '#93c5fd' : '#f3f4f6',
                  }}
                />
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: '2rem', color: '#6b7280', fontSize: '1.05rem' }}>
              <span style={{ fontWeight: 800, color: '#111827' }}>{waterIntake}</span> of {maxWater} glasses 💧
            </div>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
};

export default CaregiverDashboard;
