// LOGIN SCREEN
// TODO: Build the login UI.
// Collect email and password.
// Call the login action from AuthContext.
// Handle loading and error states.
// Navigate to the main application after successful login.
//
// API endpoint: POST /auth/login

// API contract: POST /auth/login → { user, access_token }.
// Demo currently authenticates against in-memory accounts, not a real backend.
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signIn, busy } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (!password) { setError('Enter your password.'); return; }
    try { await signIn({ email: email.trim(), password }); router.replace('/'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to sign in.'); }
  };
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Sign In</Text>
        <Text style={styles.subtitle}>Enter your email and password.</Text>
        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} placeholder="name@example.com" placeholderTextColor="#777" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail}/>
        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#777" secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} onSubmitEditing={submit}/>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={[styles.submit, busy && styles.disabled]} disabled={busy} onPress={submit}>
          {busy ? <ActivityIndicator color="white" /> : <Text style={styles.submitText}>Sign In</Text>}
        </Pressable>
        <Link href="/register" style={styles.link}>Don't have an account? Create one</Link>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>Back</Text></Pressable>
        <Text style={styles.demo}>Demo mode: register an account first. Data resets when the app reloads.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#111' }, content: { flexGrow: 1, paddingHorizontal: 24, justifyContent: 'center' },
  title: { color: '#fff', fontSize: 28, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#aaa', textAlign: 'center', marginBottom: 25 },
  label: { color: '#ddd', marginBottom: 7, fontWeight: '600', fontSize: 13 },
  input: { color: '#fff', borderWidth: 1, borderColor: '#666', backgroundColor: '#1c1c1c', borderRadius: 8, padding: 13, marginBottom: 17 },
  error: { color: '#ff7070', marginBottom: 12 },
  submit: { backgroundColor: '#5553d9', padding: 14, borderRadius: 7, alignItems: 'center' }, disabled: { opacity: 0.6 },
  submitText: { color: '#fff', fontWeight: '700' }, link: { color: '#aaaaff', textAlign: 'center', marginTop: 21 },
  back: { alignItems: 'center', marginTop: 18 }, backText: { color: '#ccc' },
  demo: { color: '#888', fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 26 },
});
