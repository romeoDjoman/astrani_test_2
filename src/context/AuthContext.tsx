import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  resendVerificationEmail,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  testConnection,
} from '../lib/firebase';
import {
  createOrUpdateUserProfile,
  fetchFavoritesFromDb,
  fetchUserProfile,
  toggleFavoriteInDb,
} from '../lib/firestoreService';
import { UserProfile } from '../types/astrani';
import firebaseConfig from '../../firebase-applet-config.json';

export interface AuthErrorState {
  code: string;
  domain?: string;
  projectId?: string;
}

export interface EmailAuthResult {
  ok: boolean;
  needsVerification?: boolean;
  errorCode?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  firestoreOnline: boolean;
  isAdmin: boolean;
  favorites: string[];
  authError: AuthErrorState | null;
  clearAuthError: () => void;
  signIn: () => Promise<boolean>;
  signInWithEmailPassword: (email: string, password: string) => Promise<EmailAuthResult>;
  signUpWithEmailPassword: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<EmailAuthResult>;
  sendPasswordReset: (email: string) => Promise<EmailAuthResult>;
  resendVerification: () => Promise<EmailAuthResult>;
  refreshUserVerification: () => Promise<boolean>;
  signOut: () => Promise<void>;
  updateProfile: (next: UserProfile) => Promise<void>;
  toggleFavorite: (productId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractAuthCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  return 'auth/unknown';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreOnline, setFirestoreOnline] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [authError, setAuthError] = useState<AuthErrorState | null>(null);

  const clearAuthError = () => setAuthError(null);

  const hydrateUserSession = async (firebaseUser: User | null) => {
    setUser(firebaseUser);
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      setFavorites([]);
      setAuthReady(true);
      return;
    }

    const verified = firebaseUser.emailVerified;
    let adminFlag =
      verified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    if (!adminFlag && verified) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        adminFlag = adminSnap.exists();
      } catch {
        adminFlag = false;
      }
    }
    setIsAdmin(adminFlag);

    if (verified && firebaseUser.email) {
      try {
        let existingProfile = await fetchUserProfile(firebaseUser.uid);
        if (!existingProfile) {
          const parts = (firebaseUser.displayName || '').trim().split(/\s+/);
          existingProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            firstname: parts[0] || 'Client',
            lastname: parts.slice(1).join(' ') || '',
            phone: firebaseUser.phoneNumber || '',
            addresses: [],
          };
          await createOrUpdateUserProfile(existingProfile, true);
        }
        setProfile(existingProfile);
        const favIds = await fetchFavoritesFromDb(firebaseUser.uid);
        setFavorites(favIds);
      } catch (err) {
        console.error('Failed to initialize user profile:', err);
      }
    } else {
      setProfile(null);
      setFavorites([]);
    }

    setAuthReady(true);
  };

  useEffect(() => {
    testConnection().then((ok) => setFirestoreOnline(ok));
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void hydrateUserSession(firebaseUser);
    });
    return unsubscribe;
  }, []);

  const signIn = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      return true;
    } catch (err: unknown) {
      const code = extractAuthCode(err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return false;
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError({
          code,
          domain: typeof window !== 'undefined' ? window.location.hostname : '',
          projectId: firebaseConfig.projectId,
        });
        return false;
      }
      setAuthError({ code });
      return false;
    }
  };

  const signInWithEmailPassword = async (
    email: string,
    password: string
  ): Promise<EmailAuthResult> => {
    setAuthError(null);
    try {
      const cred = await signInWithEmail(email, password);
      await hydrateUserSession(cred.user);
      return { ok: true, needsVerification: !cred.user.emailVerified };
    } catch (err: unknown) {
      const code = extractAuthCode(err);
      setAuthError({ code });
      return { ok: false, errorCode: code };
    }
  };

  const signUpWithEmailPassword = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<EmailAuthResult> => {
    setAuthError(null);
    try {
      const cred = await signUpWithEmail(email, password, fullName);
      await hydrateUserSession(cred.user);
      return { ok: true, needsVerification: !cred.user.emailVerified };
    } catch (err: unknown) {
      const code = extractAuthCode(err);
      setAuthError({ code });
      return { ok: false, errorCode: code };
    }
  };

  const sendPasswordReset = async (email: string): Promise<EmailAuthResult> => {
    setAuthError(null);
    try {
      await resetPassword(email);
      return { ok: true };
    } catch (err: unknown) {
      const code = extractAuthCode(err);
      return { ok: false, errorCode: code };
    }
  };

  const resendVerification = async (): Promise<EmailAuthResult> => {
    try {
      await resendVerificationEmail();
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, errorCode: extractAuthCode(err) };
    }
  };

  const refreshUserVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    await hydrateUserSession(auth.currentUser);
    return auth.currentUser.emailVerified;
  };

  const signOut = async () => {
    setAuthError(null);
    await signOutUser();
  };

  const updateProfile = async (next: UserProfile) => {
    await createOrUpdateUserProfile(next, false);
    setProfile(next);
  };

  const toggleFavorite = async (productId: string) => {
    if (!user || !user.emailVerified) {
      await signIn();
      return;
    }
    const already = favorites.includes(productId);
    setFavorites((prev) =>
      already ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    try {
      await toggleFavoriteInDb(user.uid, productId, !already);
    } catch (err) {
      setFavorites((prev) =>
        already ? [...prev, productId] : prev.filter((id) => id !== productId)
      );
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        firestoreOnline,
        isAdmin,
        favorites,
        authError,
        clearAuthError,
        signIn,
        signInWithEmailPassword,
        signUpWithEmailPassword,
        sendPasswordReset,
        resendVerification,
        refreshUserVerification,
        signOut,
        updateProfile,
        toggleFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
