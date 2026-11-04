// AUTH CONTEXT
// TODO: Implement app-wide authentication state.
// This should keep track of the logged-in user and provide actions for:
// register, login, and logout.
//
// Use the functions from src/api/auth.ts.
// Store/retrieve the access token using src/utils/storage.ts.
//
// Keep authentication state here rather than duplicating it across screens.
// Wrap the app with the provider in src/app/_layout.tsx.

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AuthUser, demoLogin, demoRegister, LoginRequest, RegisterRequest } from '@/services/auth-service';

type AuthContextValue = {
  user: AuthUser | null;
  busy: boolean;
  signIn: (input: LoginRequest) => Promise<void>;
  signUp: (input: RegisterRequest) => Promise<void>;
  signOut: () => void;
};
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = useCallback(async (input: LoginRequest) => {
    setBusy(true);
    try { setUser(await demoLogin(input)); }
    finally { setBusy(false); }
  }, []);

  const signUp = useCallback(async (input: RegisterRequest) => {
    setBusy(true);
    try { setUser(await demoRegister(input)); }
    finally { setBusy(false); }
  }, []);

  const signOut = useCallback(() => { setUser(null); }, []);
  const value = useMemo(() => ({ user, busy, signIn, signUp, signOut }), [user, busy, signIn, signUp, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

