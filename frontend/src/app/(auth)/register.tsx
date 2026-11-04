// REGISTER SCREEN
// TODO: Build the registration UI.
// Collect email, password, and display name.
// Call the register action from AuthContext.
// Handle loading and error states.
//
// API endpoint: POST /auth/register

// API contract: POST /auth/register with { email, password, display_name }.
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signUp, busy } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setError('');
    if (!displayName.trim()) { setError('Enter a display name.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (password.length < 8) { setError('Use at least 8 characters for the demo password.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    try { await signUp({ display_name: displayName.trim(), email: email.trim(), password }); router.replace('/'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to create account.'); }
  };
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Register to keep a personal restaurant journal.</Text>
        <Text style={styles.label}>Display Name</Text>
        <TextInput style={styles.input} placeholder="Your name" placeholderTextColor="#777" autoComplete="name" value={displayName} onChangeText={setDisplayName}/>
        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} placeholder="name@example.com" placeholderTextColor="#777" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail}/>
        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.input} placeholder="At least 8 characters" placeholderTextColor="#777" secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword}/>
        <Text style={styles.label}>Confirm Password</Text>
        <TextInput style={styles.input} placeholder="Re-enter password" placeholderTextColor="#777" secureTextEntry autoComplete="new-password" value={confirm} onChangeText={setConfirm}/>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={[styles.submit, busy && styles.disabled]} disabled={busy} onPress={submit}>
          {busy ? <ActivityIndicator color="white" /> : <Text style={styles.submitText}>Create Account</Text>}
        </Pressable>
        <Link href="/login" style={styles.link}>Already registered? Sign in</Link>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>Back</Text></Pressable>
        <Text style={styles.demo}>Demo accounts exist only in memory and reset on reload.</Text>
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

