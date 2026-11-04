// AUTH API
// API functions for:
// POST /auth/register
// POST /auth/login
//
// Logout is local only (the contract has no logout endpoint), so it lives in the
// auth context: it just removes the stored token.
// See the API contract for the request and response shapes.
//
// This file should contain API functions only.
// Do not put UI code here.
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
