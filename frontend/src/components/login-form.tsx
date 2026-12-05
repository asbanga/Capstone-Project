/**
 * Login Form
 *
 * Provides the user interface for signing into an existing account.
 * Validates email and password inputs before submitting credentials.
 *
 * Responsibilities:
 * - Validate required credentials and display field-specific errors.
 * - Display authentication errors returned by the parent screen.
 * - Manage keyboard navigation and password visibility.
 * - Prevent input changes while authentication is in progress.
 *
 * Authentication requests and navigation are handled by the parent
 * LoginScreen through callback properties.
 */

import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormError } from '@/components/form-error';
import { PrimaryButton } from '@/components/primary-button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { View } from 'react-native';
import { Spacing } from '@/constants/theme';

type Props = {
  onSubmit: (email: string, password: string) => void;
  isLoading: boolean;
  error: string | null;
  onCreateAccount: () => void;
};

type FieldErrors = { email?: string; password?: string };

// Validate credentials locally before sending them to the authentication handler.
function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email';
  if (!password) errors.password = 'Enter your password';
  return errors;
}

export function LoginForm({ onSubmit, isLoading, error, onCreateAccount }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  function handleSubmit() {
    const trimmed = email.trim();
    const errors = validate(trimmed, password);
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) onSubmit(trimmed, password);
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ThemedText type="subtitle">Welcome back</ThemedText>

            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              error={fieldErrors.email}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!isLoading}
            />
            <TextField
              ref={passwordRef}
              label="Password"
              value={password}
              onChangeText={setPassword}
              error={fieldErrors.password}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
              editable={!isLoading}
            />

            <FormError message={error} />
            <PrimaryButton title="Log in" onPress={handleSubmit} isLoading={isLoading} />

            <ThemedText type="linkPrimary" onPress={onCreateAccount} accessibilityRole="link">
              Create an account
            </ThemedText>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
});

