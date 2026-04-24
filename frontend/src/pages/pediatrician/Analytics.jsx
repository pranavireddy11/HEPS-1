import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, Tooltip } from 'recharts';
import { collection, query, where, onSnapshot, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Sparkles, Loader2, User, RefreshCw } from 'lucide-react';
import { runGrowthAnalysis } from '../../lib/gemini';
import { getFallbackGrowthAnalysis } from '../../lib/fallback';

const Analytics = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [approvedChildIds, setApprovedChildIds] = useState([]);

  const [meals, setMeals] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiSource, setAiSource] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  // 1. Fetch connected children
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
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setChildren(data);
    });

    return () => {
      unsubAppt();
      unsubChildren();
    };
  }, [user]);

  // Set default selection when children load
  const availableChildren = children.filter(c => approvedChildIds.includes(c.id));
  useEffect(() => {
    if (availableChildren.length > 0 && !selectedChildId) {
      setSelectedChildId(availableChildren[0].id);
    }
  }, [availableChildren, selectedChildId]);

  // 2. Fetch meals for selected child
  useEffect(() => {
    if (!selectedChildId) return;

    const mealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChildId));
    const unsub = onSnapshot(mealsQ, (snap) => {
      const m = [];
      snap.forEach(doc => m.push(doc.data()));
      setMeals(m);
    });
    return () => unsub();
  }, [selectedChildId]);

  const selectedChild = availableChildren.find(c => c.id === selectedChildId);

  // When child switches, load saved insights from Firestore
  useEffect(() => {
    if (!selectedChildId) return;
    setAiInsights(null);
    setAiSource('');
    setAiError('');
    const loadSaved = async () => {
      const ref = doc(db, 'analyticsInsights', selectedChildId);
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data().data) {
        setAiInsights(snap.data().data);
        setAiSource('saved');
      }
    };
    loadSaved();
  }, [selectedChildId]);

  // Button-click AI analysis
  const handleAnalyze = async () => {
    if (!selectedChild || isGenerating) return;
    setIsGenerating(true);
    setAiError('');
    setAiInsights(null);
    setAiSource('');
    try {
      const history = [{ month: 'Current', weight: selectedChild.weight || 15, height: selectedChild.height || 100 }];
      const data = await runGrowthAnalysis(history);
      await setDoc(doc(db, 'analyticsInsights', selectedChildId), {
        data, childId: selectedChildId, updatedAt: serverTimestamp()
      });
      setAiInsights(data);
      setAiSource('generated');
    } catch (err) {
      console.error('AI Analysis failed:', err);
      const isQuotaError = err.message?.includes('QUOTA_EXCEEDED') || err.message?.includes('429') || err.message?.includes('limit');

      if (isQuotaError) {
        // Silently use fallback
        const fallbackData = getFallbackGrowthAnalysis([]);
        await setDoc(doc(db, 'analyticsInsights', selectedChildId), {
          data: fallbackData, childId: selectedChildId, updatedAt: serverTimestamp(), isFallback: true
        });
        setAiInsights(fallbackData);
        setAiSource('fallback');
      } else {
        setAiError('Analysis failed: ' + err.message);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // Derived Dynamic Data
  const dayCounts = { 'Mon': 0, 'Tue': 0, 'Wed': 0, 'Thu': 0, 'Fri': 0, 'Sat': 0, 'Sun': 0 };
  meals.forEach(m => {
    let d;
    if (m.date) d = new Date(m.date);
    else if (m.dateString) d = new Date(m.dateString);
    else if (m.createdAt) d = m.createdAt.toDate ? m.createdAt.toDate() : new Date(m.createdAt);
    else if (m.loggedAt) d = m.loggedAt.toDate ? m.loggedAt.toDate() : new Date(m.loggedAt);
    else d = new Date();

    // Fix timezone issues
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayStr = days[d.getDay()];
    if (dayCounts[dayStr] !== undefined) dayCounts[dayStr]++;
  });

  const weeklyMealsData = Object.keys(dayCounts).map(k => ({ name: k, meals: dayCounts[k] }));

  // Growth Data Mock based on current real stats
  const baseW = selectedChild?.weight || 15;
  const baseH = selectedChild?.height || 100;
  const growthData = [
    { month: 'Jan', weight: baseW - 1, height: baseH - 2 },
    { month: 'Feb', weight: baseW - 0.5, height: baseH - 1 },
    { month: 'Mar', weight: baseW, height: baseH },
  ];

  const nutritionData = [
    { name: 'Protein', value: 30, color: '#f472b6' },
    { name: 'Carbs', value: 45, color: '#a78bfa' },
    { name: 'Fats', value: 15, color: '#99f6e4' },
    { name: 'Fiber', value: 10, color: '#bae6fd' },
  ];

  return (
    <DashboardLayout role="pediatrician" userName={user?.username}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '0.25rem', color: '#111827' }}>Analytics</h2>
          <p style={{ color: '#6b7280', margin: 0 }}>Gemini AI health insights & tracking on connected patients</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {availableChildren.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.5rem', borderRadius: '999px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              {availableChildren.map(child => (
                <div
                  key={child.id}
                  onClick={() => setSelectedChildId(child.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    background: child.id === selectedChildId ? (child.gender === 'male' ? '#dbeafe' : '#fae8ff') : 'transparent',
                    color: child.id === selectedChildId ? (child.gender === 'male' ? '#1e40af' : '#86198f') : '#4b5563',
                    padding: '0.25rem 0.75rem', borderRadius: '999px', fontWeight: 600, cursor: 'pointer',
                    transition: 'all 0.2s'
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

          <button
            onClick={handleAnalyze}
            disabled={isGenerating || !selectedChild}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              background: isGenerating ? '#e5e7eb' : '#fae8ff',
              color: isGenerating ? '#9ca3af' : '#86198f',
              border: 'none', borderRadius: '999px', padding: '0.6rem 1.2rem',
              fontWeight: 600, fontSize: '0.9rem', cursor: isGenerating ? 'not-allowed' : 'pointer',
            }}
          >
            {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {isGenerating ? 'Analyzing...' : 'AI Analyze'}
          </button>
        </div>
      </div>

      {/* AI Error */}
      {aiError && (
        <div style={{ 
          background: aiError.includes('Limit') || aiError.includes('fallback') ? '#fef3c7' : '#fee2e2', 
          color: aiError.includes('Limit') || aiError.includes('fallback') ? '#92400e' : '#dc2626', 
          padding: '1rem 1.5rem', 
          borderRadius: '16px', 
          marginBottom: '1.5rem', 
          border: `1px solid ${aiError.includes('Limit') || aiError.includes('fallback') ? '#fde68a' : '#fecaca'}` 
        }}>
          {aiError.includes('Limit') || aiError.includes('fallback') ? '✨ ' : '⚠️ '}{aiError}
        </div>
      )}

      {isGenerating && (
        <div style={{ background: '#ede9fe', padding: '1.25rem 2rem', borderRadius: '24px', display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem', color: '#4c1d95' }}>
          <Loader2 size={22} className="animate-spin" />
          <span style={{ fontWeight: 500 }}>Gemini is analyzing {selectedChild?.name}'s growth data...</span>
        </div>
      )}

      {!isGenerating && aiInsights && (
        <div style={{ background: 'linear-gradient(to right, #f5f3ff, #fdf4ff)', padding: '1.5rem 2rem', borderRadius: '24px', display: 'flex', gap: '1.5rem', alignItems: 'flex-start', marginBottom: '1.5rem', border: '1px solid #ede9fe' }}>
          <div style={{ padding: '0.875rem', background: '#e0e7ff', borderRadius: '50%', flexShrink: 0 }}>
            <Sparkles size={28} color="#4f46e5" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <h3 style={{ margin: 0, color: '#312e81', fontSize: '1.2rem' }}>AI Growth Analysis — {selectedChild?.name}</h3>
              {aiSource === 'saved' && (
                <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.6rem', borderRadius: '999px' }}>Using saved result</span>
              )}
            </div>
            <p style={{ margin: '0 0 0.4rem 0', color: '#4338ca', fontWeight: 500 }}>Status: {aiInsights.growthStatus || 'Healthy'}</p>
            <p style={{ margin: 0, color: '#4f46e5', fontSize: '0.95rem' }}>{aiInsights.predictions || 'Continuing on a positive curve.'}</p>
            {aiInsights.alerts && aiInsights.alerts.length > 0 && (
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {aiInsights.alerts.map((a, i) => <span key={i} style={{ background: '#fee2e2', color: '#b91c1c', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem' }}>{a}</span>)}
              </div>
            )}
          </div>
          <button onClick={handleAnalyze} disabled={isGenerating} style={{ background: 'transparent', border: '1px solid #c4b5fd', borderRadius: '999px', padding: '0.4rem 0.8rem', cursor: 'pointer', color: '#7c3aed', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', flexShrink: 0 }}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      )}

      {availableChildren.length > 0 && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>

            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', color: '#111827' }}>Logged Meals</h3>
              <div style={{ height: 250 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyMealsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                    <Bar dataKey="meals" fill="#fbcfe8" radius={[8, 8, 8, 8]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', color: '#111827' }}>Nutrition Breakdown</h3>
              <div style={{ height: 200, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nutritionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {nutritionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1rem' }}>
                {nutritionData.map(item => (
                  <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#6b7280' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color }}></span>
                    {item.name}
                  </div>
                ))}
              </div>
            </div>

          </div>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', color: '#111827' }}>Growth Tracker</h3>
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <YAxis yAxisId="left" orientation="left" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} domain={['dataMin - 5', 'dataMax + 5']} />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} domain={['dataMin - 5', 'dataMax + 5']} />
                  <Tooltip />
                  <Line yAxisId="left" type="monotone" dataKey="weight" stroke="#a78bfa" strokeWidth={2} activeDot={{ r: 6 }} />
                  <Line yAxisId="right" type="monotone" dataKey="height" stroke="#f472b6" strokeWidth={2} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#6b7280' }}>
                <span style={{ width: 12, height: 3, background: '#a78bfa', borderRadius: '2px' }}></span>
                Weight (kg)
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#6b7280' }}>
                <span style={{ width: 12, height: 3, background: '#f472b6', borderRadius: '2px' }}></span>
                Height (cm)
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};

export default Analytics;
