/**
 * Shared API Client
 *
 * Provides a centralized HTTP request handler for all backend API calls.
 * API modules use apiRequest() to communicate with the server.
 *
 * Responsibilities:
 * - Retrieve the API base URL from Expo configuration (app.config.ts).
 * - Attach stored authentication tokens to authorized requests.
 * - Serialize request bodies and parse JSON responses.
 * - Enforce a 10-second timeout on network requests.
 * - Convert unsuccessful responses into standardized ApiError objects.
 * - Notify the authentication context when an authenticated request
 *   receives a 401 Unauthorized response.
 *
 * The authentication context registers an unauthorized callback to
 * avoid introducing a circular dependency between API networking
 * and authentication state management.
 *
 * This module handles networking only. UI behavior, authentication
 * state, and individual API endpoint definitions live elsewhere.
 */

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

// AuthContext registers a callback here to handle expired or revoked tokens
// without requiring the API client to import authentication state directly.
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  // Authentication endpoints explicitly disable token attachment.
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
