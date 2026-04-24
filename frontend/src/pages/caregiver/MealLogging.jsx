import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Check, X, Calendar as CalendarIcon, User } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';

const MealLogging = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [meals, setMeals] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Local date string YYYY-MM-DD
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().split('T')[0];
  });
  
  // Modal state
  const [isLogging, setIsLogging] = useState(false);
  const [mealTypeToLog, setMealTypeToLog] = useState('');
  const [newMealTags, setNewMealTags] = useState('');

  // Fetch children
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
  }, [user]);

  // Fetch meals for selected child
  useEffect(() => {
    if (!selectedChildId) {
      setMeals([]);
      return;
    }
    
    // Simplification for prototype: just fetching all meals for this child and parsing out the selected date locally.
    const q = query(collection(db, 'meals'), where('childId', '==', selectedChildId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setMeals(data);
    });
    return () => unsubscribe();
  }, [selectedChildId]);

  const defaultMeals = [
    { type: 'Breakfast', time: '7:30 AM', icon: '🥣', iconBg: '#e0e7ff' },
    { type: 'Lunch', time: '12:00 PM', icon: '🥗', iconBg: '#dcfce7' },
    { type: 'Snack', time: '3:30 PM', icon: '🍎', iconBg: '#fee2e2' },
    { type: 'Dinner', time: '6:30 PM', icon: '🍜', iconBg: '#fef3c7' }
  ];

  const handleLogMeal = async (e) => {
    e.preventDefault();
    if (!mealTypeToLog || !newMealTags) return;
    
    const tagsArray = newMealTags.split(',').map(t => t.trim()).filter(Boolean);
    const child = children.find(c => c.id === selectedChildId);
    
    try {
      await addDoc(collection(db, 'meals'), {
        childId: selectedChildId,
        caregiverId: user.uid,
        type: mealTypeToLog.type,
        time: mealTypeToLog.time,
        icon: mealTypeToLog.icon,
        iconBg: mealTypeToLog.iconBg,
        tags: tagsArray,
        loggedAt: serverTimestamp(),
        dateString: selectedDate
      });
      
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title: 'Meal Logged',
        message: `Successfully logged ${mealTypeToLog.type} for ${child?.name || 'your child'}.`,
        read: false,
        createdAt: serverTimestamp()
      });

      setIsLogging(false);
      setNewMealTags('');
    } catch (err) {
      console.error("error logging meal", err);
    }
  };

  const getLoggedMealInfo = (type) => {
    // Match meals exactly to the selectedDate
    return meals.find(m => {
      if (m.type !== type) return false;
      if (m.dateString) return m.dateString === selectedDate;
      if (m.loggedAt) {
        const d = m.loggedAt.toDate ? m.loggedAt.toDate() : new Date(m.loggedAt);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().split('T')[0] === selectedDate;
      }
      return false;
    });
  };

  const selectedChild = children.find(c => c.id === selectedChildId);
  const loggedCount = defaultMeals.filter(m => getLoggedMealInfo(m.type)).length;
  const progressPercent = (loggedCount / 4) * 100;

  return (
    <DashboardLayout role="caregiver" userName={user?.username || "Caregiver"}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Meal Logging</h2>
          <p style={{ color: '#6b7280', margin: 0 }}>Log {selectedChild?.name || 'your child'}'s daily meals</p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Date Picker Input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.5rem 1rem', borderRadius: '999px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <CalendarIcon size={18} color="#6b7280" />
            <input 
              type="date" 
              value={selectedDate} 
              onChange={e => setSelectedDate(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: 600, color: '#374151', cursor: 'pointer' }}
            />
          </div>

          {children.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.5rem', borderRadius: '999px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
               {children.map(child => (
                 <div 
                   key={child.id}
                   onClick={() => setSelectedChildId(child.id)}
                   style={{ 
                     display: 'flex', alignItems: 'center', gap: '0.5rem', 
                     background: child.id === selectedChildId ? (child.gender === 'male' ? '#dbeafe' : '#fae8ff') : 'transparent',
                     color: child.id === selectedChildId ? (child.gender === 'male' ? '#1e40af' : '#86198f') : '#4b5563',
                     padding: '0.25rem 0.75rem', borderRadius: '999px', fontWeight: 600, cursor: 'pointer' 
                   }}>
                   <div style={{ 
                     width: 28, height: 28, borderRadius: '50%', 
                     background: child.gender === 'male' ? '#bfdbfe' : '#f5d0fe', 
                     display: 'flex', alignItems: 'center', justifyContent: 'center' 
                   }}>
                     <User size={14} color={child.gender === 'male' ? '#1e3a8a' : '#701a75'} />
                   </div>
                   {child.id === selectedChildId ? child.name : ''}
                 </div>
               ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', marginBottom: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
         <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
           <span style={{ fontWeight: 600, color: '#374151' }}>Daily Progress ({selectedDate})</span>
           <span style={{ color: '#a78bfa', fontWeight: 600 }}>{loggedCount}/4 logged</span>
         </div>
          <div style={{ width: '100%', height: '12px', background: '#fdf2f8', borderRadius: '999px', overflow: 'hidden' }}>
           <div style={{ width: `${progressPercent}%`, height: '100%', background: '#fbcfe8', borderRadius: '999px', transition: 'width 0.3s ease' }}></div>
         </div>
      </div>

      {isLogging && (
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', marginBottom: '2rem', boxShadow: 'var(--shadow-md)', position: 'relative' }}>
          <button onClick={() => setIsLogging(false)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20}/></button>
          <h3 style={{ marginTop: 0 }}>Log {mealTypeToLog.type} for {selectedDate}</h3>
          <form onSubmit={handleLogMeal} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="input-group">
              <label className="input-label">What did they eat? (comma separated)</label>
              <input type="text" className="input-control" placeholder="e.g. Apples, Peanut Butter, Crackers" value={newMealTags} onChange={e => setNewMealTags(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">Save Meal</button>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {selectedChildId ? defaultMeals.map((mealTemplate) => {
          const loggedMeal = getLoggedMealInfo(mealTemplate.type);
          const isLogged = !!loggedMeal;
          const tags = loggedMeal ? loggedMeal.tags : [];

          return (
            <div key={mealTemplate.type} style={{ 
              background: 'white', borderRadius: '16px', padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)', border: isLogged ? '1px solid #e0e7ff' : '1px solid transparent'
            }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                 <div style={{ width: 56, height: 56, borderRadius: '50%', background: mealTemplate.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem' }}>
                   {mealTemplate.icon}
                 </div>
                 <div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                     <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#111827' }}>{mealTemplate.type}</h3>
                     {isLogged && <Check size={16} color="#8b5cf6" />}
                   </div>
                   <div style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: tags.length > 0 ? '0.5rem' : '0' }}>
                     🕒 {mealTemplate.time}
                   </div>
                   {tags.length > 0 && (
                     <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                       {tags.map((tag, i) => (
                         <span key={i} style={{ background: '#f3f4f6', color: '#6b7280', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                           {tag}
                         </span>
                       ))}
                     </div>
                   )}
                 </div>
               </div>
               <button onClick={() => { setMealTypeToLog(mealTemplate); setIsLogging(true); }} style={{ 
                 padding: '0.5rem 1.5rem', borderRadius: '999px', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer',
                 border: isLogged ? '1px solid #d1d5db' : 'none', background: isLogged ? 'transparent' : '#a78bfa', color: isLogged ? '#4b5563' : 'white',
               }}>
                 {isLogged ? 'Edit' : 'Log Meal'}
               </button>
            </div>
          );
        }) : (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-light)' }}>
            Please add a child profile first before logging meals.
          </div>
        )}
      </div>
      
    </DashboardLayout>
  );
};

export default MealLogging;
