/**
 * Login Screen
 *
 * Connects the login form to the application's authentication system
 * and manages the login process.
 *
 * Responsibilities:
 * - Display the reusable LoginForm component.
 * - Submit user credentials through AuthContext.
 * - Track loading and error states during authentication.
 * - Navigate to the main application after a successful login.
 * - Provide navigation to the account registration screen.
 *
 * AuthContext handles the authentication request and session
 * management, while LoginForm handles user input and presentation.
 *
 * Because the application does not currently use protected routes
 * to redirect authenticated users automatically, this screen
 * explicitly navigates to the Map tab after successful login.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ApiError } from '@/api/types';
import { LoginForm } from '@/components/login-form';
import { useAuth } from '@/context/auth-context';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(email: string, password: string) {
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      // No auth gate yet (Stack.Protected in _layout.tsx), so go to the tabs by hand.
      router.replace('/');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <LoginForm
      onSubmit={handleSubmit}
      isLoading={isLoading}
      error={error}
      onCreateAccount={() => router.push('/register')}
    />
  );
}
