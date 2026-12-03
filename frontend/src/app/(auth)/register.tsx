/**
 * Registration Screen
 *
 * Connects the account registration form to the application's
 * authentication system and manages the registration process.
 *
 * Responsibilities:
 * - Display the reusable RegisterForm component.
 * - Submit email, password, and display name through AuthContext.
 * - Track loading and error states during account creation.
 * - Navigate to the main application after successful registration.
 * - Provide navigation back to the login screen.
 *
 * AuthContext handles account creation and session management,
 * while RegisterForm handles input validation and presentation.
 *
 * Successful registration also authenticates the new user.
 * Because the application does not currently use protected
 * routes for automatic redirection, this screen explicitly
 * navigates to the Map tab after registration.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ApiError } from '@/api/types';
import { RegisterForm } from '@/components/register-form';
import { useAuth } from '@/context/auth-context';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(email: string, password: string, displayName: string) {
    setError(null);
    setIsLoading(true);
    try {
      await register(email, password, displayName);
      // Registering also logs in. No auth gate yet, so go to the tabs by hand.
      router.replace('/');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  // Register is only reached from Log In, so going back returns there.
  return (
    <RegisterForm
      onSubmit={handleSubmit}
      isLoading={isLoading}
      error={error}
      onLogIn={() => router.back()}
    />
  );
}
