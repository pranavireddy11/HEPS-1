import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Sparkles, AlertTriangle, CheckCircle, Search, User, Apple, Droplets, TrendingUp } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../hooks/useAuth';

const ProgressBar = ({ label, current, max, color, bgColor, isWarning }) => {
  const percentage = Math.max(0, Math.min(100, (current / max) * 100));
  return (
    <div style={{ padding: '1.25rem', background: bgColor || '#fafaf9', borderRadius: '16px', border: `1px solid ${isWarning ? '#fecaca' : '#f3f4f6'}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <span style={{ fontWeight: 600, color: '#374151', fontSize: '0.95rem' }}>{label}</span>
        {isWarning
          ? <AlertTriangle size={16} color="#ef4444" />
          : <CheckCircle size={16} color="#a78bfa" />}
      </div>
      <div style={{ width: '100%', height: '8px', background: '#f3f4f6', borderRadius: '999px', overflow: 'hidden' }}>
        <div style={{ width: `${percentage}%`, height: '100%', background: color, borderRadius: '999px', transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#9ca3af', display: 'flex', justifyContent: 'space-between' }}>
        <span>{current} / {max}</span>
        <span style={{ color: isWarning ? '#ef4444' : '#a78bfa', fontWeight: 600 }}>{Math.round(percentage)}%</span>
      </div>
    </div>
  );
};

const NutritionMonitor = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [meals, setMeals] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [approvedChildIds, setApprovedChildIds] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);

  useEffect(() => {
    if (!user?.uid) return;

    const apptQ = query(collection(db, 'appointments'), where('pediatricianId', '==', user.uid), where('status', '==', 'Approved'));
    const unsubAppt = onSnapshot(apptQ, (snap) => {
      const ids = snap.docs.map(doc => doc.data().childId);
      setApprovedChildIds([...new Set(ids)]);
    });

    const q = query(collection(db, 'children'));
    const unsubChildren = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setPatients(data);
    });

    return () => { unsubAppt(); unsubChildren(); };
  }, [user]);

  const filteredPatients = patients
    .filter(p => approvedChildIds.includes(p.id))
    .filter(p => p.name?.toLowerCase().includes(searchTerm.toLowerCase()));

  useEffect(() => {
    if (filteredPatients.length > 0 && !selectedChildId) {
      setSelectedChildId(filteredPatients[0].id);
    }
  }, [filteredPatients, selectedChildId]);

  useEffect(() => {
    if (!selectedChildId) return;
    const mealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChildId));
    const unsub = onSnapshot(mealsQ, (snap) => {
      setMeals(snap.docs.map(d => d.data()));
    });
    return () => unsub();
  }, [selectedChildId]);

  const selectedPatient = filteredPatients.find(p => p.id === selectedChildId);
  const loggedMealsToday = meals.filter(m => {
    if (!m.dateString) return false;
    return m.dateString === new Date().toISOString().split('T')[0];
  }).length;

  return (
    <DashboardLayout role="pediatrician" userName={user?.username}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', margin: '0 0 0.25rem 0', color: '#111827' }}>Nutrition Monitoring</h1>
          <p style={{ color: '#6b7280', margin: 0 }}>Track nutrient intake across your connected patients</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search size={16} color="#9ca3af" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search patient..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-control"
              style={{ paddingLeft: '2.5rem', width: '200px', borderRadius: '999px' }}
            />
          </div>

          {/* Child selector */}
          {filteredPatients.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.5rem', borderRadius: '999px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              {filteredPatients.map(child => (
                <div
                  key={child.id}
                  onClick={() => setSelectedChildId(child.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    background: child.id === selectedChildId ? (child.gender === 'male' ? '#dbeafe' : '#fae8ff') : 'transparent',
                    color: child.id === selectedChildId ? (child.gender === 'male' ? '#1e40af' : '#86198f') : '#4b5563',
                    padding: '0.25rem 0.75rem', borderRadius: '999px', fontWeight: 600, cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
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

      {/* AI Summary Banner */}
      <div style={{ background: 'linear-gradient(135deg, #fae8ff 0%, #dbeafe 100%)', padding: '1.5rem 2rem', borderRadius: '24px', display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '2rem', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', flexShrink: 0 }}>
          <Sparkles size={24} color="#a78bfa" />
        </div>
        <div>
          <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.05rem', color: '#111827', fontWeight: 700 }}>Nutrition Overview</h4>
          <p style={{ margin: 0, color: '#4b5563', fontSize: '0.9rem', lineHeight: '1.5' }}>
            Monitoring <strong>{approvedChildIds.length}</strong> connected patient(s).
            {selectedPatient ? ` Viewing ${selectedPatient.name}'s nutrition data below.` : ' Select a patient to view their details.'}
          </p>
        </div>
      </div>

      {filteredPatients.length === 0 ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#9ca3af', background: 'white', borderRadius: '24px', border: '2px dashed #e5e7eb' }}>
          <User size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
          <p style={{ margin: 0, fontSize: '1.05rem' }}>No connected patients found. Accept appointment requests to link patient profiles.</p>
        </div>
      ) : selectedPatient ? (
        <>
          {/* Patient Summary Card */}
          <div style={{ background: 'white', borderRadius: '24px', padding: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f3f4f6', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: selectedPatient.gender === 'male' ? '#bfdbfe' : '#f5d0fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={32} color={selectedPatient.gender === 'male' ? '#1e3a8a' : '#701a75'} />
              </div>
              <div>
                <h2 style={{ margin: '0 0 0.25rem 0', fontSize: '1.4rem', color: '#111827' }}>{selectedPatient.name}</h2>
                <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem' }}>{selectedPatient.age} • {selectedPatient.gender} • {selectedPatient.diet || 'No dietary restrictions'}</p>
              </div>
            </div>

            {/* Quick Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              <div style={{ background: '#fdf2f8', borderRadius: '16px', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Meals Today</div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{loggedMealsToday}</div>
                  <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>of 4 target</div>
                </div>
                <Apple size={24} color="#f472b6" />
              </div>
              <div style={{ background: '#eff6ff', borderRadius: '16px', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Weight</div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{selectedPatient.weight || '--'}</div>
                  <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>kg</div>
                </div>
                <TrendingUp size={24} color="#60a5fa" />
              </div>
              <div style={{ background: '#f0fdf4', borderRadius: '16px', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Height</div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{selectedPatient.height || '--'}</div>
                  <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>cm</div>
                </div>
                <Droplets size={24} color="#34d399" />
              </div>
            </div>
          </div>

          {/* Nutrient Tracking */}
          <div style={{ background: 'white', borderRadius: '24px', padding: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f3f4f6', marginBottom: '2rem' }}>
            <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', color: '#111827' }}>Estimated Nutrient Levels</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <ProgressBar label="Iron" current={loggedMealsToday * 12} max={70} color="#f472b6" bgColor="#fdf2f8" isWarning={loggedMealsToday * 12 < 40} />
              <ProgressBar label="Calcium" current={loggedMealsToday * 15} max={80} color="#a78bfa" bgColor="#faf5ff" isWarning={loggedMealsToday * 15 < 50} />
              <ProgressBar label="Protein" current={loggedMealsToday * 14} max={55} color="#60a5fa" bgColor="#eff6ff" isWarning={false} />
              <ProgressBar label="Vitamin C" current={loggedMealsToday * 10} max={45} color="#34d399" bgColor="#f0fdf4" isWarning={loggedMealsToday * 10 < 30} />
            </div>
          </div>

          {/* Allergies Alert */}
          {selectedPatient.allergies && (
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '24px', padding: '1.5rem 2rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <AlertTriangle size={24} color="#ea580c" />
              <div>
                <div style={{ fontWeight: 700, color: '#9a3412', fontSize: '1rem' }}>Allergy Alert</div>
                <div style={{ color: '#7c2d12', fontSize: '0.9rem' }}>{selectedPatient.name} has reported allergies to: <strong>{selectedPatient.allergies}</strong></div>
              </div>
            </div>
          )}
        </>
      ) : null}
    </DashboardLayout>
  );
};

export default NutritionMonitor;
