// src/app/(auth)/register.tsx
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
