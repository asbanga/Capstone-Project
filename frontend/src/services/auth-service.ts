// FRONTEND AUTH CONTRACT — mirrors POST /auth/login and POST /auth/register.
// Switch to the backend adapter when the Python API is ready.
export type AuthUser = { id: string; email: string; display_name: string };
export type AuthResponse = { user: AuthUser; access_token: string };
export type LoginRequest = { email: string; password: string };
export type RegisterRequest = LoginRequest & { display_name: string };

// In demo mode, accounts and sessions exist only in memory. No credentials are persisted.
// This is NOT real authentication. Replace with HTTPS endpoints and secure token storage.
const demoAccounts = new Map<string, { user: AuthUser; password: string }>();

function delay(ms: number) { return new Promise(resolve => setTimeout(resolve, ms)); }

export async function demoLogin(input: LoginRequest): Promise<AuthUser> {
  await delay(200);
  const found = demoAccounts.get(input.email.trim().toLowerCase());
  if (!found || found.password !== input.password) {
    throw new Error('Incorrect email or password. Create a demo account first.');
  }
  return found.user;
}

export async function demoRegister(input: RegisterRequest): Promise<AuthUser> {
  await delay(200);
  const email = input.email.trim().toLowerCase();
  if (demoAccounts.has(email)) throw new Error('Email already registered.');
  const user: AuthUser = { id: `demo_${Date.now()}`, email, display_name: input.display_name.trim() };
  demoAccounts.set(email, { user, password: input.password });
  return user;
}

// PRODUCTION INTEGRATION REFERENCE (not called by demo flow):
// POST {BASE_URL}/auth/login    body: { email, password }
// POST {BASE_URL}/auth/register body: { email, password, display_name }
// Both return AuthResponse: { user: { id, email, display_name }, access_token }.
// Backend error shape: { error: string }.
// Store a real access_token with expo-secure-store; never store the user's password.
// Sign-out removes the stored token and clears the user state locally.
