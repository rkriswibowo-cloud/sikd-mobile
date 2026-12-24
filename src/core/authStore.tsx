import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  disableBiometricCredentials,
  getBiometricCredentials,
  getBiometricEnabled,
  promptBiometricAuth,
  saveBiometricCredentials,
} from './biometricService';
import { auth, isFirebaseConfigured } from './firebase';

interface AuthContextValue {
  user: User | null;
  isAuthLoading: boolean;
  biometricEnabled: boolean;
  hasSessionPassword: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithBiometric: () => Promise<void>;
  enableBiometric: (passwordOverride?: string) => Promise<void>;
  disableBiometric: () => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau password salah.';
    case 'auth/email-already-in-use':
      return 'Email sudah terdaftar. Silakan login.';
    case 'auth/weak-password':
      return 'Password minimal 6 karakter.';
    case 'auth/operation-not-allowed':
      return 'Aktifkan metode Email/Password di Firebase Console (Authentication -> Sign-in method).';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba beberapa saat lagi.';
    default:
      return err instanceof Error ? err.message : 'Autentikasi gagal.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(
    isFirebaseConfigured
  );
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [sessionPassword, setSessionPassword] = useState<string | null>(null);

  useEffect(() => {
    getBiometricEnabled().then(setBiometricEnabled);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async (email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase Auth belum dikonfigurasi.');
    }
    try {
      const trimmedEmail = email.trim();
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
      setSessionPassword(password);

      // Jika biometrik sudah diaktifkan, perbarui kredensial tersimpan
      const currentlyEnabled = await getBiometricEnabled();
      if (currentlyEnabled) {
        await saveBiometricCredentials(trimmedEmail, password);
        setBiometricEnabled(true);
      }
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const loginWithBiometric = async () => {
    const creds = await getBiometricCredentials();
    if (!creds) {
      throw new Error(
        'Login biometrik belum diaktifkan. Masuk dengan email dulu lalu aktifkan di menu Profil.'
      );
    }

    const bio = await promptBiometricAuth('Login Biometrik SIKD Mobile');
    if (!bio.success) {
      throw new Error(bio.error || 'Verifikasi biometrik gagal.');
    }

    await login(creds.email, creds.password);
  };

  const enableBiometric = async (passwordOverride?: string) => {
    const email = user?.email;
    const pwd = passwordOverride || sessionPassword;
    if (!email) {
      throw new Error('Akun tidak ditemukan.');
    }
    if (!pwd) {
      throw new Error('PASSWORD_REQUIRED');
    }

    // Verifikasi password ke Firebase bila user baru mengetik ulang password
    if (passwordOverride && auth) {
      try {
        await signInWithEmailAndPassword(auth, email, pwd);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    }

    const bio = await promptBiometricAuth(
      'Konfirmasi Sidik Jari / Wajah untuk mengaktifkan Login Biometrik'
    );
    if (!bio.success) {
      throw new Error(bio.error || 'Gagal mengaktifkan biometrik.');
    }

    await saveBiometricCredentials(email, pwd);
    setSessionPassword(pwd);
    setBiometricEnabled(true);
  };

  const disableBiometric = async () => {
    await disableBiometricCredentials();
    setBiometricEnabled(false);
  };

  const signup = async (email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase Auth belum dikonfigurasi.');
    }
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const resetPassword = async (email: string) => {
    if (!auth) return;
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const logout = async () => {
    setSessionPassword(null);
    if (auth) {
      await signOut(auth);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthLoading,
        biometricEnabled,
        hasSessionPassword: Boolean(sessionPassword),
        login,
        loginWithBiometric,
        enableBiometric,
        disableBiometric,
        signup,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
