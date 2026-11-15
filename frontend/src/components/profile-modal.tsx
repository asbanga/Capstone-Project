import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/auth-context';

type Props = { visible: boolean; onClose: () => void };
export default function ProfileModal({ visible, onClose }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const go = (path: '/login' | '/register') => { onClose(); router.push(path); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close profile" />
        <View style={[styles.panel, { marginTop: insets.top + 48 }]}>
          <Pressable onPress={onClose} style={styles.close}><Text style={styles.closeText}>✕</Text></Pressable>
          <Text style={styles.avatar}>♙</Text>
          {user ? (
            <>
              <Text style={styles.heading}>Signed in</Text>
              <Text style={styles.email} numberOfLines={2}>{user.email}</Text>
              <Pressable style={[styles.button, styles.danger]} onPress={() => { void logout(); onClose(); }}>
                <Text style={styles.buttonText}>Sign Out</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.heading}>You&apos;re not signed in</Text>
              <Text style={styles.description}>Sign in to access your journal and saved restaurants.</Text>
              <Pressable style={[styles.button, styles.primary]} onPress={() => go('/login')}>
                <Text style={styles.buttonText}>Sign In</Text>
              </Pressable>
              <Pressable style={[styles.button, styles.secondary]} onPress={() => go('/register')}>
                <Text style={styles.buttonText}>Create Account</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'flex-end', paddingHorizontal: 12 },
  panel: { width: 270, backgroundColor: '#171717', borderWidth: 1, borderColor: '#777', borderRadius: 10, padding: 16, alignItems: 'center' },
  close: { position: 'absolute', right: 8, top: 8, padding: 8, zIndex: 1 },
  closeText: { color: '#aaa', fontSize: 16 }, avatar: { color: 'white', fontSize: 42, marginTop: 9 },
  heading: { color: '#fff', fontSize: 15, fontWeight: '700', marginTop: 7, textAlign: 'center' },
  email: { color: '#ddd', marginTop: 6, marginBottom: 15, textAlign: 'center' },
  description: { color: '#aaa', textAlign: 'center', fontSize: 12, lineHeight: 18, marginVertical: 13 },
  button: { width: '100%', borderRadius: 5, paddingVertical: 11, marginTop: 9, alignItems: 'center' },
  primary: { backgroundColor: '#5553d9' }, secondary: { backgroundColor: '#292929', borderWidth: 1, borderColor: '#777' }, danger: { backgroundColor: '#c83232' },
  buttonText: { color: 'white', fontSize: 13, fontWeight: '600' },
});
