import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { apiRequest } from '../services/api';
import type { UserProfile } from '../types/casino';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const isRegisteringRef = useRef(false);

  const syncProfileFromBackend = useCallback(async (user: User) => {
    const token = await user.getIdToken();
    const res = await apiRequest<{ player: UserProfile; isAdmin: boolean }>('/api/auth/login', {
      method: 'POST',
      tokenOverride: token,
      body: JSON.stringify({ fullName: user.displayName || undefined }),
    });
    setProfile(res.player);
    setIsAdmin(Boolean(res.isAdmin || res.player.role === 'admin'));
  }, []);

  useEffect(() => {
    let unsubSnapshot: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = null;
      }

      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      if (isRegisteringRef.current) {
        return;
      }

      try {
        await syncProfileFromBackend(user);

        // Attach real-time Firestore listener for player profile & chip balance
        const userDocPath = `users/${user.uid}`;
        unsubSnapshot = onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as UserProfile;
              setProfile(data);
              if (data.role === 'admin') {
                setIsAdmin(true);
              }
            }
          },
          (error) => {
            console.error('User snapshot listener error:', error);
            try {
              handleFirestoreError(error, OperationType.GET, userDocPath);
            } catch {
              // Avoid uncaught async exception inside listener callback
            }
          }
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to sync session.';
        setAuthError(msg);
        if (msg.toLowerCase().includes('suspended')) {
          await signOut(auth);
          setProfile(null);
          setIsAdmin(false);
        }
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, [syncProfileFromBackend]);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      setAuthError(null);
      isRegisteringRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        const token = await cred.user.getIdToken(true);
        const res = await apiRequest<{ player: UserProfile; isAdmin: boolean }>('/api/auth/register', {
          method: 'POST',
          tokenOverride: token,
          body: JSON.stringify({ fullName: fullName.trim() }),
        });
        setProfile(res.player);
        setIsAdmin(Boolean(res.isAdmin || res.player.role === 'admin'));
      } finally {
        isRegisteringRef.current = false;
        setLoading(false);
      }
    },
    []
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await syncProfileFromBackend(cred.user);
    },
    [syncProfileFromBackend]
  );

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    const cred = await signInWithPopup(auth, googleProvider);
    await syncProfileFromBackend(cred.user);
  }, [syncProfileFromBackend]);

  const sendResetEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const res = await apiRequest<{ player: UserProfile; isAdmin: boolean }>('/api/auth/me');
    setProfile(res.player);
    setIsAdmin(Boolean(res.isAdmin || res.player.role === 'admin'));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isAdmin,
        loading,
        authError,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        sendResetEmail,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
