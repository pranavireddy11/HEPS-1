import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { ChevronRight, Sparkles, Send, Loader2, Save, MessageCircle, X, RefreshCw, User } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { generateMealPlan, checkDeficiencies, chatWithNutritionist } from '../../lib/gemini';
import { getFallbackMealPlan } from '../../lib/fallback';

const MealPlans = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);

  const [chatMessages, setChatMessages] = useState([]);
  const [draftMessage, setDraftMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const chatEndRef = useRef(null);

  const [plannedMeals, setPlannedMeals] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegeneratingDay, setIsRegeneratingDay] = useState(null);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [generationError, setGenerationError] = useState('');

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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

  const selectedChild = children.find(c => c.id === selectedChildId);

  // Fetch persisted meals for the week
  useEffect(() => {
    if (!selectedChildId) return;
    const mealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChildId), where('isRecommendation', '==', true));
    const unsub = onSnapshot(mealsQ, (snap) => {
      const dbMeals = [];
      snap.forEach(doc => {
        dbMeals.push({ id: doc.id, ...doc.data() });
      });
      setPlannedMeals(dbMeals);
    });
    return () => unsub();
  }, [selectedChildId]);

  useEffect(() => {
    if (selectedChild && chatMessages.length === 0) {
      setChatMessages([{
        id: Date.now(),
        sender: 'ai',
        text: `Hi ${user?.username || 'there'}! Based on ${selectedChild.name}'s profile (${selectedChild.age}, ${selectedChild.allergies ? 'Allergies: ' + selectedChild.allergies : 'No allergies'}) I am ready to help with nutrition! Ask me anything.`
      }]);
    }
  }, [selectedChild, chatMessages.length, user]);

  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isTyping, isChatOpen]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!draftMessage.trim() || !selectedChild) return;

    const newUserMsg = { id: Date.now(), sender: 'user', text: draftMessage };
    setChatMessages(prev => [...prev, newUserMsg]);
    setDraftMessage('');
    setIsTyping(true);

    try {
      const aiResponseText = await chatWithNutritionist(
        newUserMsg.text,
        selectedChild,
        chatMessages
      );
      
      setChatMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: aiResponseText }]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: "I'm having trouble right now. Please try again later." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleGenerateFullPlan = async () => {
    if (!selectedChild) return;
    setIsGenerating(true);
    setGenerationError('');

    try {
      const preferences = [selectedChild.diet || 'General'];
      const allergies = selectedChild.allergies ? [selectedChild.allergies] : ["None"];

      const data = await generateMealPlan(selectedChild, preferences, allergies);

      if (data.meals) {
        // Delete old recommendations
        const oldMealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChild.id), where('isRecommendation', '==', true));
        const oldMealsSnap = await getDocs(oldMealsQ);
        const delPromises = oldMealsSnap.docs.map(d => deleteDoc(doc(db, 'meals', d.id)));
        await Promise.all(delPromises);

        // Save new ones
        const savePromises = data.meals.map(meal => {
          return addDoc(collection(db, 'meals'), {
            childId: selectedChild.id,
            food: meal.suggestedFood || meal.food || 'Healthy Meal',
            mealType: meal.mealType || 'Snack',
            day: meal.day || selectedDay,
            nutritionTags: meal.nutritionTags || ['Healthy'],
            date: new Date().toISOString(),
            isRecommendation: true
          });
        });
        await Promise.all(savePromises);
      } else {
        setGenerationError("AI response was missing the meals array.");
      }
    } catch (err) {
      console.error(err);
      const isQuotaError = err.message.includes('429') || err.message.includes('Quota') || err.message.includes('limit');

      if (isQuotaError) {
        // Silently use fallback without showing an error banner
        const fallbackData = getFallbackMealPlan(selectedChild.age);

        // Delete old recommendations
        const oldMealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChild.id), where('isRecommendation', '==', true));
        const oldMealsSnap = await getDocs(oldMealsQ);
        const delPromises = oldMealsSnap.docs.map(d => deleteDoc(doc(db, 'meals', d.id)));
        await Promise.all(delPromises);

        // Save fallback ones
        const savePromises = fallbackData.meals.map(meal => {
          return addDoc(collection(db, 'meals'), {
            childId: selectedChild.id,
            food: meal.suggestedFood,
            mealType: meal.mealType,
            day: meal.day,
            nutritionTags: meal.nutritionTags,
            date: new Date().toISOString(),
            isRecommendation: true,
            isFallback: true
          });
        });
        await Promise.all(savePromises);
      } else {
        setGenerationError("Failed to generate meal plan: " + err.message);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateDay = async (day) => {
    if (!selectedChild) return;
    setIsRegeneratingDay(day);
    setGenerationError('');

    try {
      const preferences = [selectedChild.diet || 'General'];
      const allergies = selectedChild.allergies ? [selectedChild.allergies] : ["None"];

      const data = await generateMealPlan(selectedChild, preferences, allergies);

      if (data.meals) {
        const newDayMeals = data.meals.filter(m => m.day === day);

        const oldMealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChild.id), where('isRecommendation', '==', true), where('day', '==', day));
        const oldMealsSnap = await getDocs(oldMealsQ);
        const delPromises = oldMealsSnap.docs.map(d => deleteDoc(doc(db, 'meals', d.id)));
        await Promise.all(delPromises);

        const savePromises = newDayMeals.map(meal => {
          return addDoc(collection(db, 'meals'), {
            childId: selectedChild.id,
            food: meal.suggestedFood || meal.food || 'Healthy Meal',
            mealType: meal.mealType || 'Snack',
            day: meal.day || day,
            nutritionTags: meal.nutritionTags || ['Healthy'],
            date: new Date().toISOString(),
            isRecommendation: true
          });
        });
        await Promise.all(savePromises);
      }
    } catch (err) {
      console.error(err);
      const isQuotaError = err.message.includes('429') || err.message.includes('Quota') || err.message.includes('limit');

      if (isQuotaError) {
        // Silently use fallback
        const fallbackData = getFallbackMealPlan(selectedChild.age);
        const newDayMeals = fallbackData.meals.filter(m => m.day === day);

        const oldMealsQ = query(collection(db, 'meals'), where('childId', '==', selectedChild.id), where('isRecommendation', '==', true), where('day', '==', day));
        const oldMealsSnap = await getDocs(oldMealsQ);
        const delPromises = oldMealsSnap.docs.map(d => deleteDoc(doc(db, 'meals', d.id)));
        await Promise.all(delPromises);

        const savePromises = newDayMeals.map(meal => {
          return addDoc(collection(db, 'meals'), {
            childId: selectedChild.id,
            food: meal.suggestedFood,
            mealType: meal.mealType,
            day: meal.day,
            nutritionTags: meal.nutritionTags,
            date: new Date().toISOString(),
            isRecommendation: true,
            isFallback: true
          });
        });
        await Promise.all(savePromises);
      } else {
        setGenerationError(`Failed to regenerate meals for ${day}.`);
      }
    } finally {
      setIsRegeneratingDay(null);
    }
  };

  const getIconForMeal = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('breakfast')) return { icon: '🥣', bg: '#fef3c7' };
    if (t.includes('lunch')) return { icon: '🥗', bg: '#dcfce7' };
    if (t.includes('snack')) return { icon: '🍎', bg: '#fee2e2' };
    return { icon: '🍜', bg: '#f3e8ff' }; // Pastel lavender for dinner
  };

  const filteredMeals = plannedMeals.filter(m => m.day === selectedDay);

  return (
    <DashboardLayout role="caregiver" userName={user?.username || "Caregiver"}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 style={{ fontSize: '1.8rem', margin: 0, color: '#111827' }}>Meal Plans</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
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
                    padding: '0.25rem 0.75rem', borderRadius: '999px', fontWeight: 600, cursor: 'pointer',
                    border: child.id === selectedChildId ? (child.gender === 'male' ? '1px solid #bfdbfe' : '1px solid #f5d0fe') : '1px solid transparent'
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

      <div style={{ maxWidth: '800px' }}>

        {/* Days Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', background: 'white', padding: '0.5rem', borderRadius: '999px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', flexWrap: 'wrap', gap: '0.5rem' }}>
            {days.map(day => (
              <div key={day} onClick={() => setSelectedDay(day)} style={{
                padding: '0.5rem 1rem',
                borderRadius: '999px',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.9rem',
                background: day === selectedDay ? '#d8b4e2' : 'transparent', // Pastel Lavender
                color: day === selectedDay ? 'white' : '#6b7280',
                transition: 'all 0.2s'
              }}>
                {day.substring(0, 3)}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Moved Regenerate button here */}
            {!isGenerating && filteredMeals.length > 0 && (
              <button
                onClick={() => handleRegenerateDay(selectedDay)}
                disabled={isRegeneratingDay === selectedDay}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: '1px solid #fbcfe8', padding: '0.5rem 1rem', borderRadius: '999px', cursor: 'pointer', color: '#9d174d', fontSize: '0.85rem', fontWeight: 600, transition: 'all 0.2s' }}
              >
                {isRegeneratingDay === selectedDay ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                Regenerate {selectedDay}
              </button>
            )}

            <button
              onClick={handleGenerateFullPlan}
              disabled={isGenerating || !selectedChild}
              className="btn btn-primary"
              style={{ borderRadius: '999px', display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#d8b4e2', border: 'none', padding: '0.5rem 1rem', color: '#000', fontSize: '0.85rem' }}
            >
              {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {isGenerating ? 'Generating...' : 'New Plan'}
            </button>
          </div>
        </div>

        {generationError && (
          <div style={{ 
            background: generationError.includes('Limit Exceeded') || generationError.includes('fallback') ? '#fef3c7' : '#fee2e2', 
            color: generationError.includes('Limit Exceeded') || generationError.includes('fallback') ? '#92400e' : '#dc2626', 
            padding: '1rem', 
            borderRadius: '16px', 
            marginBottom: '1.5rem', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            border: `1px solid ${generationError.includes('Limit Exceeded') || generationError.includes('fallback') ? '#fde68a' : '#fecaca'}` 
          }}>
            {generationError.includes('Limit Exceeded') || generationError.includes('fallback') ? <Sparkles size={20} /> : <X size={20} />}
            <span>{generationError}</span>
          </div>
        )}

        {/* Meals List */}
        <div style={{ display: 'flex', flexDirection: 'column', background: 'white', borderRadius: '24px', padding: '1rem', boxShadow: '0 4px 10px rgba(0,0,0,0.02)', minHeight: '400px', border: '1px solid #fdf2f8' }}>
          {isGenerating ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '3rem', color: '#d8b4e2' }}>
              <Loader2 size={40} className="animate-spin" style={{ marginBottom: '1rem' }} />
              <p style={{ margin: 0, fontWeight: 500, fontSize: '1.1rem', color: '#111827' }}>Gemini is engineering the perfect plan...</p>
              <span style={{ fontSize: '0.9rem', color: '#9ca3af', marginTop: '0.5rem' }}>Analyzing requirements</span>
            </div>
          ) : filteredMeals.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '3rem', color: '#9ca3af', textAlign: 'center' }}>
              <Sparkles size={40} style={{ marginBottom: '1rem', opacity: 0.5, color: '#fbcfe8' }} />
              <p style={{ margin: 0, fontSize: '1.1rem' }}>No meals generated yet. Click "Generate New Plan" to use Gemini AI.</p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {filteredMeals.map((meal, idx) => {
                  const { icon, bg } = getIconForMeal(meal.mealType);
                  return (
                    <div key={meal.id || idx} style={{
                      padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      background: '#fffaff', borderRadius: '16px', border: '1px solid #fdf2f8'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                        <div style={{ minWidth: 56, height: 56, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem' }}>
                          {icon}
                        </div>
                        <div>
                          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#d8b4e2', letterSpacing: '0.05em', marginBottom: '0.2rem', textTransform: 'uppercase' }}>{meal.mealType}</div>
                          <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827', marginBottom: '0.5rem' }}>{meal.food}</h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            {meal.nutritionTags?.map(tag => (
                              <span key={tag} style={{ color: '#9d174d', fontSize: '0.8rem', background: '#fbcfe8', padding: '0.2rem 0.75rem', borderRadius: '999px', fontWeight: 600 }}>{tag}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Floating AI Assistant Chat */}
      <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 100 }}>
        {isChatOpen && (
          <div style={{ position: 'absolute', bottom: '5rem', right: 0, width: '380px', background: 'white', borderRadius: '24px', display: 'flex', flexDirection: 'column', height: '500px', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', overflow: 'hidden', border: '1px solid #fdf2f8' }}>

            <div style={{ padding: '1.5rem', background: '#fdf2f8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #fbcfe8' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 40, height: 40, background: '#fbcfe8', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={20} color="#9d174d" />
                </div>
                <div>
                  <h3 style={{ margin: 0, color: '#9d174d', fontSize: '1.1rem' }}>AI Nutritionist</h3>
                  <p style={{ margin: 0, color: '#f472b6', fontSize: '0.85rem' }}>Powered by Gemini</p>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#9d174d' }}>
                <X size={24} />
              </button>
            </div>

            <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', background: '#fffaff' }}>
              {chatMessages.map(msg => (
                <div key={msg.id} style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  background: msg.sender === 'user' ? '#d8b4e2' : 'white', // Pastel Lavender
                  color: msg.sender === 'user' ? 'white' : '#374151',
                  padding: '1rem 1.25rem',
                  borderRadius: msg.sender === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  maxWidth: '85%',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                  lineHeight: '1.5',
                  fontSize: '0.95rem',
                  border: msg.sender === 'ai' ? '1px solid #fbcfe8' : 'none'
                }}>
                  {msg.text}
                </div>
              ))}
              {isTyping && (
                <div style={{ alignSelf: 'flex-start', background: 'white', padding: '1rem 1.25rem', borderRadius: '20px 20px 20px 4px', border: '1px solid #fbcfe8', color: '#9ca3af', fontStyle: 'italic', fontSize: '0.9rem' }}>
                  Gemini is typing...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div style={{ padding: '1rem', borderTop: '1px solid #fdf2f8', background: 'white' }}>
              <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.75rem' }}>
                <input
                  type="text"
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder={`Ask about ${selectedChild?.name || 'meals'}...`}
                  style={{ flex: 1, padding: '0.8rem 1.25rem', borderRadius: '999px', border: '1px solid #fbcfe8', background: '#fffaff', outline: 'none' }}
                />
                <button disabled={isTyping} type="submit" style={{ width: 44, height: 44, borderRadius: '50%', background: '#fbcfe8', color: '#9d174d', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
                  <Send size={18} />
                </button>
              </form>
            </div>
          </div>
        )}

        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          style={{ width: 64, height: 64, borderRadius: '50%', background: '#d8b4e2', color: 'white', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 10px 25px rgba(216, 180, 226, 0.4)', transition: 'transform 0.2s', transform: isChatOpen ? 'scale(0.9)' : 'scale(1)' }}
        >
          {isChatOpen ? <X size={28} /> : <MessageCircle size={28} />}
        </button>
      </div>

    </DashboardLayout>
  );
};

export default MealPlans;
