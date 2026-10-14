// LOGIN SCREEN
// TODO: Build the login UI.
// Collect email and password.
// Call the login action from AuthContext.
// Handle loading and error states.
// Navigate to the main application after successful login.
//
// API endpoint: POST /auth/login

import { Link } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';

export default function LoginScreen() {
  return (
    <PlaceholderScreen title="Log In">
      <Link href="/register">
        <ThemedText type="linkPrimary">Create an account</ThemedText>
      </Link>
    </PlaceholderScreen>
  );
}
