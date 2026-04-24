import React, { useState, useRef, useEffect } from 'react';
import { Bell, Search, User, LogOut, UserCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { auth, db } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';

const Topbar = ({ userName }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, 'notifications'), 
      where('userId', '==', user.uid),
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      // Sort in JS instead of compound index to save complex index setup time
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setNotifications(data);
    });
    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const roleText = user?.role === 'pediatrician' ? 'Pediatrician' : 'Caregiver';
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="topbar" style={{ position: 'relative', zIndex: 50 }}>
      <div></div> {/* Empty div to maintain flex space-between if it's there */}

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', position: 'relative' }}>
        
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button 
            style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center' }}
            onClick={() => setNotifOpen(!notifOpen)}
          >
            <Bell size={24} color="var(--color-text-main)" />
            {unreadCount > 0 && (
               <span style={{ position: 'absolute', top: -5, right: -5, background: 'var(--color-pink)', color: '#000000', fontSize: '0.6rem', fontWeight: 'bold', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 {unreadCount}
               </span>
            )}
          </button>

          {notifOpen && (
            <div style={{
              position: 'absolute', top: '140%', right: -50, background: 'white', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
              width: '320px', padding: '1rem', border: '1px solid #f3f4f6', zIndex: 100
            }}>
               <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>Notifications</h3>
               <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
                 {notifications.length > 0 ? notifications.map(notif => (
                   <div key={notif.id} style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem', background: notif.read ? 'transparent' : '#f5f3ff', borderRadius: '12px' }}>
                     <div style={{ width: 8, height: 8, borderRadius: '50%', background: notif.read ? '#d1d5db' : '#8b5cf6', marginTop: '0.4rem' }}></div>
                     <div>
                       <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#111827', marginBottom: '0.2rem' }}>{notif.title}</div>
                       <div style={{ fontSize: '0.85rem', color: '#4b5563', lineHeight: '1.4' }}>{notif.message}</div>
                     </div>
                   </div>
                 )) : (
                   <div style={{ color: '#9ca3af', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>No notifications yet!</div>
                 )}
               </div>
            </div>
          )}
        </div>

        <div 
          ref={dropdownRef}
          style={{ position: 'relative' }}
        >
          <div 
            style={{ width: 40, height: 40, borderRadius: '50%', background: '#d8b4e2', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <User size={20} color="white" />
          </div>

          {dropdownOpen && (
            <div style={{
              position: 'absolute', top: '120%', right: 0, background: 'white', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
              width: '240px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid #f3f4f6'
            }}>
               <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.75rem', marginBottom: '0.25rem' }}>
                 <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.95rem' }}>{userName || 'User'}</div>
                 <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>{roleText}</div>
               </div>

               <button 
                 onClick={() => navigate('/login')}
                 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.6rem', textAlign: 'left', background: 'transparent', border: 'none', borderRadius: '8px', cursor: 'pointer', color: '#4b5563', fontSize: '0.9rem', transition: 'background 0.2s' }}
                 onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                 onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
               >
                 <UserCircle size={18} />
                 Login to Another Account
               </button>

               <button 
                 onClick={handleLogout}
                 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.6rem', textAlign: 'left', background: '#fee2e2', border: 'none', borderRadius: '8px', cursor: 'pointer', color: '#dc2626', fontSize: '0.9rem', transition: 'opacity 0.2s' }}
                 onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
                 onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
               >
                 <LogOut size={18} />
                 Logout
               </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;

