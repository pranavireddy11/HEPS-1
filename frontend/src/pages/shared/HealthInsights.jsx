import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Sparkles, TrendingUp, ShieldCheck, Brain, Loader2, User } from 'lucide-react';
import { generateHealthInsights } from '../../lib/gemini';
import { getFallbackHealthInsights } from '../../lib/fallback';

const HealthInsights = ({ role }) => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [approvedChildIds, setApprovedChildIds] = useState(null); // null means not yet loaded
  const [selectedChildId, setSelectedChildId] = useState('');
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 1. For pediatricians: fetch their approved child IDs from appointments
  useEffect(() => {
    if (!user?.uid || role !== 'pediatrician') {
      setApprovedChildIds([]); // empty array means no filter needed (caregiver case handled below)
      return;
    }
    const apptQ = query(collection(db, 'appointments'), where('pediatricianId', '==', user.uid), where('status', '==', 'Approved'));
    const unsub = onSnapshot(apptQ, (snap) => {
      const ids = snap.docs.map(doc => doc.data().childId);
      setApprovedChildIds([...new Set(ids)]);
    });
    return () => unsub();
  }, [user, role]);

  // 2. Fetch relevant children
  useEffect(() => {
    if (!user?.uid) return;

    let q;
    if (role === 'caregiver') {
      q = query(collection(db, 'children'), where('caregiverId', '==', user.uid));
    } else {
      // Fetch all children; we'll filter by approvedChildIds
      q = query(collection(db, 'children'));
    }

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChildren(data);
    });

    return () => unsub();
  }, [user, role]);

  // 3. Once both children and approvedChildIds are ready, pick the first available
  const visibleChildren = role === 'pediatrician' && approvedChildIds !== null
    ? children.filter(c => approvedChildIds.includes(c.id))
    : children;

  useEffect(() => {
    if (visibleChildren.length > 0 && !selectedChildId) {
      setSelectedChildId(visibleChildren[0].id);
    }
  }, [visibleChildren, selectedChildId]);

  // 4. Load or Generate Insights
  useEffect(() => {
    if (!selectedChildId || !user) return;

    const child = visibleChildren.find(c => c.id === selectedChildId);
    if (!child) return;

    setLoading(true);
    setError('');
    setInsights(null);

    const insightRef = doc(db, 'healthInsights', selectedChildId);

    const unsub = onSnapshot(insightRef, async (docSnap) => {
      if (docSnap.exists() && docSnap.data().data) {
        setInsights(docSnap.data().data);
        setLoading(false);
      } else if (role === 'caregiver') {
        // Caregivers auto-generate
        try {
          const logsQ = query(collection(db, 'meals'), where('childId', '==', selectedChildId));
          const logsSnap = await getDocs(logsQ);
          const foodLogs = logsSnap.docs.map(d => d.data());
          const generated = await generateHealthInsights(child, foodLogs, []);
          await setDoc(insightRef, {
            childId: selectedChildId,
            data: generated,
            updatedAt: serverTimestamp()
          });
        } catch (genErr) {
          console.error('Failed to generate AI insights:', genErr);
          const isQuotaError = genErr.message?.includes('429') || genErr.message?.includes('Quota') || genErr.message?.includes('limit');

          if (isQuotaError) {
            const fallback = getFallbackHealthInsights(child);
            setInsights(fallback);
            await setDoc(insightRef, {
              childId: selectedChildId,
              data: fallback,
              updatedAt: serverTimestamp(),
              isFallback: true
            });
          } else {
            setError('Failed to generate insights. Please check your API key.');
          }
          setLoading(false);
        }
      } else {
        // Pediatrician — no insights yet, show a helpful message
        setInsights(null);
        setLoading(false);
        setError('No health insights available yet for this patient. The caregiver must open Health Insights first to generate them.');
      }
    });

    return () => unsub();
  }, [selectedChildId, role]);

  const handleRefresh = async () => {
    if (!selectedChildId || role !== 'caregiver') return;
    setLoading(true);
    try {
      const child = visibleChildren.find(c => c.id === selectedChildId);
      const logsQ = query(collection(db, 'meals'), where('childId', '==', selectedChildId));
      const logsSnap = await getDocs(logsQ);
      const foodLogs = logsSnap.docs.map(d => d.data());

      const generated = await generateHealthInsights(child, foodLogs, []);
      const insightRef = doc(db, 'healthInsights', selectedChildId);
      await setDoc(insightRef, {
        childId: selectedChildId,
        data: generated,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error(err);
      setError('Failed to refresh insights.');
    } finally {
      setLoading(false);
    }
  };

  const activeChild = visibleChildren.find(c => c.id === selectedChildId);

  return (
    <DashboardLayout role={role} userName={user?.name || user?.username}>
      <div style={{ padding: '0 1rem', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 100px)' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2rem', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Health Insights
            </h1>
            <p style={{ margin: '0.25rem 0 0 0', color: '#6b7280' }}>
              {activeChild ? `${activeChild.name}'s AI health analysis` : "Select a child profile to analyze"}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            {visibleChildren.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.5rem', borderRadius: '999px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                {visibleChildren.map(child => (
                  <div
                    key={child.id}
                    onClick={() => { setSelectedChildId(child.id); setInsights(null); setError(''); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.5rem',
                      background: child.id === selectedChildId ? (child.gender === 'male' ? '#dbeafe' : '#fae8ff') : 'transparent',
                      color: child.id === selectedChildId ? (child.gender === 'male' ? '#1e40af' : '#86198f') : '#4b5563',
                      padding: '0.25rem 0.75rem', borderRadius: '999px', fontWeight: 600, cursor: 'pointer'
                    }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: child.gender === 'male' ? '#bfdbfe' : '#f5d0fe',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <User size={16} color={child.gender === 'male' ? '#1e3a8a' : '#701a75'} />
                    </div>
                    {child.id === selectedChildId ? child.name : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '1rem', borderRadius: '12px', marginBottom: '2rem' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
            <Loader2 size={48} className="animate-spin" color="#fbcfe8" style={{ marginBottom: '1rem' }} />
            <p>Gemini is analyzing {activeChild?.name || 'the'} health data...</p>
          </div>
        ) : insights ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Overall Score */}
            <div style={{ background: 'linear-gradient(135deg, #f5f3ff 0%, #fdf4ff 100%)', borderRadius: '24px', padding: '2rem', display: 'flex', alignItems: 'center', gap: '2rem', border: '1px solid #ede9fe' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '24px', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a855f7', boxShadow: '0 4px 10px rgba(168, 85, 247, 0.1)' }}>
                <Sparkles size={40} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#1f2937', fontWeight: 700 }}>Overall Health Score</h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <span style={{ fontSize: '3.5rem', fontWeight: 800, color: '#a855f7', lineHeight: 1 }}>{insights.score || 85}</span>
                  <span style={{ fontSize: '1.2rem', color: '#9ca3af', fontWeight: 600 }}>/ 100</span>
                </div>
                <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280', fontSize: '1.05rem' }}>
                  Great progress! The current dietary balance is supporting strong development.
                </p>
              </div>
            </div>

            {/* Growth */}
            <div style={{ background: 'white', borderRadius: '24px', padding: '1.5rem 2rem', display: 'flex', alignItems: 'flex-start', gap: '1.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f3f4f6' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22c55e', flexShrink: 0 }}>
                <TrendingUp size={28} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827', marginBottom: '0.5rem' }}>{insights.growth?.title || "Growth on Track"}</h3>
                <p style={{ margin: 0, color: '#6b7280', lineHeight: 1.5 }}>
                  {insights.growth?.description || "Height and weight are within the expected range for their age group. Keep up the balanced diet!"}
                </p>
              </div>
            </div>

            {/* Immunity */}
            <div style={{ background: 'white', borderRadius: '24px', padding: '1.5rem 2rem', display: 'flex', alignItems: 'flex-start', gap: '1.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f3f4f6' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#eab308', flexShrink: 0 }}>
                <ShieldCheck size={28} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827', marginBottom: '0.5rem' }}>{insights.immunity?.title || "Immune Support"}</h3>
                <p style={{ margin: 0, color: '#6b7280', lineHeight: 1.5 }}>
                  {insights.immunity?.description || "Ensure adequate Vitamin C intake. Adding citrus fruits or bell peppers can help strengthen immunity."}
                </p>
              </div>
            </div>

            {/* Brain */}
            <div style={{ background: 'white', borderRadius: '24px', padding: '1.5rem 2rem', display: 'flex', alignItems: 'flex-start', gap: '1.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f3f4f6' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a855f7', flexShrink: 0 }}>
                <Brain size={28} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827', marginBottom: '0.5rem' }}>{insights.brain?.title || "Brain Development"}</h3>
                <p style={{ margin: 0, color: '#6b7280', lineHeight: 1.5 }}>
                  {insights.brain?.description || "Omega-3 fatty acids are important at this age. Consider adding fish or walnuts to weekly meals."}
                </p>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              {role === 'caregiver' && (
                <button
                  onClick={handleRefresh}
                  className="btn btn-outline"
                  style={{ padding: '0.5rem 1.5rem', borderRadius: '999px', fontSize: '0.9rem' }}
                >
                  Refresh Insights
                </button>
              )}
            </div>

          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', flexDirection: 'column', gap: '0.5rem', textAlign: 'center' }}>
            {visibleChildren.length === 0
              ? (role === 'pediatrician' ? 'No connected patients found. Approve appointment requests to link patients.' : 'Add a child profile to see insights.')
              : 'No insights available.'}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HealthInsights;
