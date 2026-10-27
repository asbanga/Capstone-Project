// src/app/(auth)/login.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LoginForm } from '@/components/login-form';

export default function LoginScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // TEMP: fake request until AuthContext exists. Replace with useAuth().login.
  async function handleSubmit(email: string, _password: string) {
    setError(null);
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
    if (email === 'wrong@example.com') setError('Invalid email or password');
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
