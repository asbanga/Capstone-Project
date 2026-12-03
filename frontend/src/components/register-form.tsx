/**
 * Registration Form
 *
 * Provides the input fields and validation required to create a new account.
 * Collects a display name, email, password, and password confirmation.
 *
 * Responsibilities:
 * - Validate user input against backend registration requirements.
 * - Display field-specific validation and server errors.
 * - Manage keyboard navigation between form fields.
 * - Disable inputs and display loading feedback during submission.
 *
 * Account creation and navigation are handled by the parent
 * RegisterScreen through callback properties.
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
  onSubmit: (email: string, password: string, displayName: string) => void;
  isLoading: boolean;
  error: string | null;
  onLogIn: () => void;
};

type Fields = { displayName: string; email: string; password: string; confirm: string };
type FieldErrors = Partial<Record<keyof Fields, string>>;

// Limits match the backend's RegisterRequest, so a valid form never hits its generic 422.
function validate({ displayName, email, password, confirm }: Fields): FieldErrors {
  const errors: FieldErrors = {};
  if (!displayName) errors.displayName = 'Enter your name';
  else if (displayName.length > 100) errors.displayName = 'Name must be 100 characters or fewer';
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (password.length > 128) errors.password = 'Password must be 128 characters or fewer';
  if (confirm !== password) errors.confirm = "Passwords don't match";
  return errors;
}

export function RegisterForm({ onSubmit, isLoading, error, onLogIn }: Props) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);

  function handleSubmit() {
    const fields = { displayName: displayName.trim(), email: email.trim(), password, confirm };
    const errors = validate(fields);
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) onSubmit(fields.email, password, fields.displayName);
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ThemedText type="subtitle">Create your account</ThemedText>

            <TextField
              label="Display name"
              value={displayName}
              onChangeText={setDisplayName}
              error={fieldErrors.displayName}
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              editable={!isLoading}
            />
            <TextField
              ref={emailRef}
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
              placeholder="At least 8 characters"
              value={password}
              onChangeText={setPassword}
              error={fieldErrors.password}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => confirmRef.current?.focus()}
              editable={!isLoading}
            />
            <TextField
              ref={confirmRef}
              label="Confirm password"
              value={confirm}
              onChangeText={setConfirm}
              error={fieldErrors.confirm}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
              editable={!isLoading}
            />

            <FormError message={error} />
            <PrimaryButton title="Create account" onPress={handleSubmit} isLoading={isLoading} />

            <ThemedText type="linkPrimary" onPress={onLogIn} accessibilityRole="link">
              Already have an account? Log in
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