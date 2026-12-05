/**
 * Authentication API
 *
 * Handles user registration and login requests to the backend.
 *
 * Endpoints:
 * - POST /auth/register — Creates a user account.
 * - POST /auth/login — Authenticates an existing user.
 *
 * Both endpoints return an AuthResponse containing the user
 * information and an access token.
 *
 * Authentication tokens are not required for these requests.
 * Token storage and local logout are managed by AuthContext,
 * since the backend does not provide a logout endpoint.
 *
 * Request and response types follow the API contract.
 * This module contains API requests only; UI and authentication
 * state management are handled elsewhere.
 */

import { apiRequest } from '@/api/client';
import type { AuthResponse } from '@/api/types';

export function register(
  email: string,
  password: string,
  display_name: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, display_name },
    auth: false,
  });
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
}
