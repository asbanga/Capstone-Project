// SECURE STORAGE UTILITY
// Wraps expo-secure-store: save, retrieve, and remove the authentication token,
// plus the logged-in user so the app can restore the session on startup (the
// contract has no "who am I" endpoint).
//
// The access token is a credential and should not be stored in plain
// AsyncStorage or hard-coded into the application.
import * as SecureStore from 'expo-secure-store';

import type { User } from '@/api/types';

const TOKEN_KEY = 'access_token';
const USER_KEY = 'user';

export function saveToken(token: string): Promise<void> {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

// Returns null when no one is logged in.
export function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export function removeToken(): Promise<void> {
  return SecureStore.deleteItemAsync(TOKEN_KEY);
}

export function saveUser(user: User): Promise<void> {
  return SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

// Returns null when no user is saved.
export async function getUser(): Promise<User | null> {
  const saved = await SecureStore.getItemAsync(USER_KEY);
  return saved ? (JSON.parse(saved) as User) : null;
}

export function removeUser(): Promise<void> {
  return SecureStore.deleteItemAsync(USER_KEY);
}
