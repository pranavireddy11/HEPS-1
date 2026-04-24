import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, getDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Send, User, MessageSquare } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';

const Messages = () => {
  const [searchParams] = useSearchParams();
  const toUserId = searchParams.get('to');
  const { user } = useAuth();
  
  const [conversations, setConversations] = useState([]);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [allMessages, setAllMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef(null);

  // 1. Resolve 'toUserId' into a user object if navigating from Directory
  useEffect(() => {
    if (toUserId) {
      const fetchToUser = async () => {
        try {
          let userDoc = await getDoc(doc(db, 'users', toUserId));
          if (!userDoc.exists()) userDoc = await getDoc(doc(db, 'caregivers', toUserId));
          if (!userDoc.exists()) userDoc = await getDoc(doc(db, 'pediatricians', toUserId));
          if (userDoc.exists()) {
            setActiveChatUser({ id: userDoc.id, ...userDoc.data() });
          }
        } catch (err) {
          console.error("Error fetching user to chat with", err);
        }
      };
      fetchToUser();
    }
  }, [toUserId]);

  // 2. Load ALL messages sent OR received by this user to avoid composite index errors
  useEffect(() => {
    if (!user?.uid) return;

    const messagesRef = collection(db, 'messages');
    const qSent = query(messagesRef, where('senderId', '==', user.uid));
    const qReceived = query(messagesRef, where('receiverId', '==', user.uid));

    // Combine locally
    const messageTracker = new Map();

    const processSnapshot = (snapshot) => {
      snapshot.docChanges().forEach(change => {
        if (change.type === 'added' || change.type === 'modified') {
           messageTracker.set(change.doc.id, { id: change.doc.id, ...change.doc.data() });
        }
        if (change.type === 'removed') {
           messageTracker.delete(change.doc.id);
        }
      });
      const messagesArr = Array.from(messageTracker.values()).sort((a,b) => (a.timestamp?.toMillis() || 0) - (b.timestamp?.toMillis() || 0));
      setAllMessages(messagesArr);
    };

    const unsubSent = onSnapshot(qSent, processSnapshot);
    const unsubReceived = onSnapshot(qReceived, processSnapshot);

    return () => {
      unsubSent();
      unsubReceived();
    };
  }, [user]);

  const fetchedPartnerIds = useRef(new Set());

  // 3. Extract unique conversations from allMessages
  useEffect(() => {
    if (!user?.uid || allMessages.length === 0) return;

    const extractConversations = async () => {
      const partnerIds = new Set();
      allMessages.forEach(msg => {
         if (msg.senderId === user.uid) partnerIds.add(msg.receiverId);
         if (msg.receiverId === user.uid) partnerIds.add(msg.senderId);
      });

      for (const pId of Array.from(partnerIds)) {
         if (!fetchedPartnerIds.current.has(pId)) {
            // Record fetch attempt to prevent duplication
            fetchedPartnerIds.current.add(pId);

            // Fetch partner data dynamically from unified structure
            let partnerUserDoc = await getDoc(doc(db, 'users', pId));
            
            // Legacy fallbacks
            if (!partnerUserDoc.exists()) partnerUserDoc = await getDoc(doc(db, 'caregivers', pId));
            if (!partnerUserDoc.exists()) partnerUserDoc = await getDoc(doc(db, 'pediatricians', pId));
            
            if (partnerUserDoc.exists()) {
              setConversations(prev => {
                if (prev.find(p => p.id === pId)) return prev;
                return [...prev, { id: pId, ...partnerUserDoc.data() }];
              });
            }
         }
      }
    };
    extractConversations();
  }, [allMessages, user]);

  // Auto-scroll when active chat messages change
  const activeMessages = allMessages.filter(m => 
    (m.senderId === user?.uid && m.receiverId === activeChatUser?.id) || 
    (m.receiverId === user?.uid && m.senderId === activeChatUser?.id)
  );
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChatUser || !user) return;

    const text = newMessage;
    setNewMessage("");

    try {
      await addDoc(collection(db, 'messages'), {
        senderId: user.uid,
        receiverId: activeChatUser.id,
        content: text,
        timestamp: serverTimestamp()
      });
    } catch (err) {
      console.error("Error sending message", err);
    }
  };

  const getLastMessage = (partnerId) => {
    const msgs = allMessages.filter(m => 
      (m.senderId === user?.uid && m.receiverId === partnerId) || 
      (m.receiverId === user?.uid && m.senderId === partnerId)
    );
    if (msgs.length === 0) return null;
    return msgs[msgs.length - 1];
  };

  return (
    <DashboardLayout role={user?.role} userName={user?.username}>
      <div style={{ padding: '0 1rem', maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.8rem', margin: '0 0 0.25rem 0', color: '#111827' }}>Messages</h1>
          <p style={{ margin: 0, color: '#6b7280' }}>
            {user?.role === 'caregiver' ? "Chat with your child's pediatrician" : "Chat with caregivers"}
          </p>
        </div>

        <div style={{ display: 'flex', flex: 1, gap: '2rem', overflow: 'hidden' }}>
          
          {/* Sidebar: Chat List */}
          <div style={{ width: '340px', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', padding: '1rem', paddingRight: '0.5rem', background: '#f3e8ff', borderRadius: '24px' }}>
            
            {conversations.length === 0 && !activeChatUser ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af', background: 'white', borderRadius: '24px' }}>
                No active conversations.
              </div>
            ) : null}
            
            {activeChatUser && !conversations.find(c => c.id === activeChatUser.id) && (
              <div 
                onClick={() => setActiveChatUser(activeChatUser)}
                style={{ 
                  padding: '1.25rem', borderRadius: '20px', cursor: 'pointer', transition: 'all 0.2s',
                  backgroundColor: 'white', border: '2px solid #e9d5ff', boxShadow: '0 4px 10px rgba(167, 139, 250, 0.1)'
                }}
              >
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fbcfe8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                     <User size={24} color="#9d174d" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                       <div style={{ fontWeight: 700, color: '#111827', fontSize: '1.05rem' }}>{activeChatUser.name || activeChatUser.username || "User"}</div>
                       <span style={{ fontSize: '0.75rem', color: '#a78bfa', fontWeight: 600 }}>New</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#9ca3af', textTransform: 'capitalize' }}>{activeChatUser.role}</div>
                  </div>
                </div>
              </div>
            )}

            {conversations.map((convUser) => {
              const lastMsg = getLastMessage(convUser.id);
              const isActive = activeChatUser?.id === convUser.id;
              
              return (
                <div 
                  key={convUser.id}
                  onClick={() => setActiveChatUser(convUser)}
                  style={{ 
                    padding: '1.25rem', 
                    borderRadius: '24px', 
                    cursor: 'pointer',
                    backgroundColor: 'white',
                    border: isActive ? '2px solid #e9d5ff' : '1px solid #f3f4f6',
                    boxShadow: isActive ? '0 4px 15px rgba(167, 139, 250, 0.1)' : '0 2px 5px rgba(0,0,0,0.02)',
                    transition: 'all 0.2s',
                    position: 'relative'
                  }}
                >
                  {isActive && <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', width: 8, height: 8, borderRadius: '50%', background: '#a78bfa' }} />}
                  
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a78bfa', flexShrink: 0 }}>
                       <User size={24} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.2rem' }}>
                         <div style={{ fontWeight: 700, color: '#111827', fontSize: '1.05rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                           {user?.role === 'caregiver' && convUser.role === 'pediatrician' && !convUser.name?.startsWith('Dr.') ? 'Dr. ' : ''}
                           {convUser.name || convUser.username || "User"}
                         </div>
                         <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                           {lastMsg?.timestamp ? lastMsg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                         </span>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: '#9ca3af', textTransform: 'capitalize', marginBottom: '0.4rem' }}>{convUser.role === 'pediatrician' ? 'Pediatric Nutrition' : 'Caregiver'}</div>
                      <div style={{ fontSize: '0.9rem', color: isActive ? '#4b5563' : '#9ca3af', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                         {lastMsg ? lastMsg.content : 'No messages yet'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Main Chat Area */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: 'white', borderRadius: '32px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f9fafb', overflow: 'hidden' }}>
            {activeChatUser ? (
              <>
                {/* Chat Header */}
                <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '1rem', background: 'white' }}>
                  <div>
                    <h3 style={{ margin: 0, color: '#111827', fontSize: '1.2rem' }}>
                      {user?.role === 'caregiver' && activeChatUser.role === 'pediatrician' && !activeChatUser.name?.startsWith('Dr.') ? 'Dr. ' : ''}
                      {activeChatUser.name || activeChatUser.username || "User"}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#9ca3af', textTransform: 'capitalize' }}>
                      {activeChatUser.role === 'pediatrician' ? 'Pediatric Nutrition' : 'Caregiver'}
                    </p>
                  </div>
                </div>

                {/* Messages Flow */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', background: '#faf9f6' }}>
                  {activeMessages.length === 0 && (
                    <div style={{ margin: 'auto', color: '#9ca3af', textAlign: 'center', background: 'white', padding: '2rem', borderRadius: '24px', border: '1px dashed #e5e7eb' }}>
                      <MessageSquare size={48} color="#d1d5db" style={{ marginBottom: '1rem' }} />
                      <p style={{ margin: 0 }}>Send a message to start the conversation!</p>
                    </div>
                  )}
                  {activeMessages.map((msg) => {
                    const isMine = msg.senderId === user.uid;
                    return (
                      <div key={msg.id} style={{
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                        maxWidth: '65%',
                        padding: '1rem 1.5rem',
                        borderRadius: isMine ? '24px 24px 4px 24px' : '24px 24px 24px 4px',
                        background: isMine ? '#fbcfe8' : 'white',
                        color: isMine ? '#831843' : '#374151',
                        boxShadow: isMine ? '0 4px 15px rgba(251, 207, 232, 0.4)' : '0 4px 15px rgba(0,0,0,0.03)',
                        lineHeight: 1.5,
                        fontSize: '1rem',
                        border: isMine ? 'none' : '1px solid #f3f4f6'
                      }}>
                        <div>{msg.content}</div>
                        <div style={{ fontSize: '0.75rem', color: isMine ? '#9d174d' : '#9ca3af', marginTop: '0.4rem', textAlign: isMine ? 'right' : 'left' }}>
                          {msg.timestamp?.toDate?.().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || 'Sending...'}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div style={{ padding: '1.5rem 2rem', background: 'white', borderTop: '1px solid #f3f4f6' }}>
                  <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <input 
                      type="text" 
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..." 
                      style={{ 
                        flex: 1, borderRadius: '999px', padding: '1.2rem 1.5rem', border: '1px solid #e5e7eb', 
                        outline: 'none', background: '#f9fafb', fontSize: '1rem', color: '#111827'
                      }}
                    />
                    <button 
                      type="submit" 
                      disabled={!newMessage.trim()}
                      style={{ 
                        borderRadius: '50%', width: '56px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                        background: '#a78bfa', color: 'white', border: 'none', cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
                        opacity: newMessage.trim() ? 1 : 0.5, transition: 'all 0.2s', boxShadow: '0 4px 10px rgba(167, 139, 250, 0.3)', flexShrink: 0
                      }}
                    >
                      <Send size={24} style={{ marginLeft: '2px' }} />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', flexDirection: 'column', gap: '1rem', background: '#fafaf9' }}>
                <MessageSquare size={64} opacity={0.2} />
                <p style={{ fontSize: '1.1rem' }}>Select a conversation to start chatting.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Messages;
