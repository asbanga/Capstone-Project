// src/app/(auth)/login.tsx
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
