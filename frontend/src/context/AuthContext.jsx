import React, { useEffect, useState } from 'react';
import { AuthContext } from './authContextObject';
import { auth, db, googleProvider } from '../lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup,
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState({ token: null, user: null });
  const [isReady, setIsReady] = useState(false);
  const [configError, setConfigError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Find user in caregivers
          let userDocRef = doc(db, 'caregivers', firebaseUser.uid);
          let userDoc = await getDoc(userDocRef);
          
          if (!userDoc.exists()) {
            // Find user in pediatricians
            userDocRef = doc(db, 'pediatricians', firebaseUser.uid);
            userDoc = await getDoc(userDocRef);
          }
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const user = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              ...userData
            };
            setAuthState({ token: firebaseUser.accessToken, user });
          } else {
            console.error('User document not found in any collection');
            setAuthState({ token: null, user: null });
          }
        } catch (error) {
          console.error("Error fetching user role", error);
          setAuthState({ token: null, user: null });
        }
      } else {
        setAuthState({ token: null, user: null });
      }
      setIsReady(true);
    });

    return () => unsubscribe();
  }, []);

  const login = async (credentials) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, credentials.email, credentials.password);
      const firebaseUser = userCredential.user;
      
      let userDocRef = doc(db, 'caregivers', firebaseUser.uid);
      let userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        userDocRef = doc(db, 'pediatricians', firebaseUser.uid);
        userDoc = await getDoc(userDocRef);
      }
      
      if (!userDoc.exists()) throw new Error("User profile not found in any database.");
      
      const userData = userDoc.data();
      const user = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        ...userData
      };
      
      setAuthState({ token: firebaseUser.accessToken, user });
      setConfigError('');
      
      return { token: firebaseUser.accessToken, user };
    } catch (err) {
      throw err;
    }
  };

  const loginWithGoogle = async (role) => {
    try {
      const userCredential = await signInWithPopup(auth, googleProvider);
      const firebaseUser = userCredential.user;
      
      const targetCollection = role === 'pediatrician' ? 'pediatricians' : 'caregivers';
      const userDocRef = doc(db, targetCollection, firebaseUser.uid);
      
      const userDoc = await getDoc(userDocRef);
      
      let userData;
      if (!userDoc.exists()) {
        userData = {
          uid: firebaseUser.uid,
          username: firebaseUser.displayName || 'Google User',
          email: firebaseUser.email,
          role: role || 'caregiver',
          createdAt: new Date().toISOString()
        };
        // Save to role-specific collection
        await setDoc(userDocRef, userData);
        // Save to general users collection (Requirement 1)
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          uid: firebaseUser.uid,
          name: userData.username,
          email: userData.email,
          role: userData.role,
          createdAt: userData.createdAt
        });
      } else {
        userData = userDoc.data();
      }
      
      const user = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        ...userData
      };
      
      setAuthState({ token: firebaseUser.accessToken, user });
      setConfigError('');
      
      return { token: firebaseUser.accessToken, user };
    } catch (err) {
      throw err;
    }
  };

  const register = async (payload) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
      const firebaseUser = userCredential.user;

      const newUser = {
        uid: firebaseUser.uid,
        username: payload.username,
        email: payload.email,
        role: payload.role,
        createdAt: new Date().toISOString()
      };

      const targetCollection = payload.role === 'pediatrician' ? 'pediatricians' : 'caregivers';
      await setDoc(doc(db, targetCollection, firebaseUser.uid), newUser);
      
      // Save to general users collection (Requirement 1)
      await setDoc(doc(db, 'users', firebaseUser.uid), {
        uid: firebaseUser.uid,
        name: newUser.username,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt
      });
      
      const user = {
        uid: firebaseUser.uid,
        ...newUser
      };

      setAuthState({ token: firebaseUser.accessToken, user });
      setConfigError('');
      
      return { token: firebaseUser.accessToken, user };
    } catch (err) {
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setAuthState({ token: null, user: null });
  };

  const value = {
    token: authState?.token || null,
    user: authState?.user || null,
    isAuthenticated: Boolean(authState?.token && authState?.user),
    isReady,
    configError,
    login,
    loginWithGoogle,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
