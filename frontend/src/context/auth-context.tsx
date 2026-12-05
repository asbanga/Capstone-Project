/**
 * Authentication Context
 *
 * Manages authentication state and user sessions across the application.
 * Provides registration, login, logout, and session restoration through
 * the useAuth hook.
 *
 * Responsibilities:
 * - Authenticate users through the backend authentication API.
 * - Store and restore user information and access tokens.
 * - Clear session data when the user logs out.
 * - Automatically log out users when authenticated requests return HTTP 401.
 * - Expose authentication state and actions to application screens.
 *
 * AuthProvider wraps the application in src/app/_layout.tsx.
 * Persistent storage is handled by src/utils/storage.ts, while
 * network requests are delegated to the authentication API.
 */

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { login as apiLogin, register as apiRegister } from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import type { AuthResponse, User } from '@/api/types';
import {
  getToken,
  getUser,
  removeToken,
  removeUser,
  saveToken,
  saveUser,
} from '@/utils/storage';

type AuthState = {
  user: User | null;
  // True while the saved session is being read on startup.
  isLoading: boolean;
  // These throw ApiError on failure, so the screen can show the message.
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    setUser(null);
    await Promise.all([removeToken(), removeUser()]);
  }, []);

  // Restore the session saved by a previous login.
  useEffect(() => {
    let cancelled = false;
    Promise.all([getToken(), getUser()])
      .then(([token, savedUser]) => {
        if (!cancelled && token && savedUser) setUser(savedUser);
      })
      .catch(() => {
        // Unreadable storage: start logged out.
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // An authenticated request got a 401: the token expired or the account is gone.
  useEffect(() => {
    setUnauthorizedHandler(() => void logout());
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  async function startSession({ user: newUser, access_token }: AuthResponse) {
    await Promise.all([saveToken(access_token), saveUser(newUser)]);
    setUser(newUser);
  }

  async function login(email: string, password: string) {
    await startSession(await apiLogin(email, password));
  }

  async function register(email: string, password: string, displayName: string) {
    await startSession(await apiRegister(email, password, displayName));
  }

  return (
    <AuthContext value={{ user, isLoading, login, register, logout }}>{children}</AuthContext>
  );
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
