// API CLIENT
// Shared fetch wrapper. Every request in src/api/* goes through apiRequest().
// Reads the API base URL from Constants.expoConfig.extra.apiBaseUrl (set in app.config.ts).
// Adds the Authorization header when an access token is available.
// Handles JSON responses and the standard { "error": "..." } error format.
//
// This file should contain request/network logic only.
// Do not put UI code here.
import Constants from 'expo-constants';

import { ApiError } from '@/api/types';
import { getToken } from '@/utils/storage';

const TIMEOUT_MS = 10_000;

function getBaseUrl(): string {
  const url = Constants.expoConfig?.extra?.apiBaseUrl;
  if (typeof url !== 'string' || url === '') {
    throw new Error('API_BASE_URL is not set. See frontend/.env.example.');
  }
  return url;
}

// Called when an authenticated request comes back 401 (expired or revoked token).
// The auth context registers its logout here, so this file doesn't depend on it.
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  // false for login and register, which don't send a token.
  auth?: boolean;
};

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, auth = true }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const token = auth ? await getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = getBaseUrl() + path;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401 && token) onUnauthorized?.();

  // 204 No Content (e.g. DELETE /journal/{id}) has no body to parse.
  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }
  return data as T;
}
