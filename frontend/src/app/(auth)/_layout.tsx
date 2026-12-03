
import {
  DarkTheme,
  Stack,
  ThemeProvider,
  useRouter,
} from 'expo-router';

import {
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import { AppThemeOverride } from '@/hooks/use-theme';

export default function AuthLayout() {
  const router = useRouter();

  // NEW: Consistent back button for Android and iOS.
  const renderBackButton = (screen: 'login' | 'register') => (
    <Pressable
      style={styles.backButton}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={() => {
        if (screen === 'login') {
          router.replace('/');
        } else if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/login');
        }
      }}
    >
      <Text style={styles.backText}>‹</Text>
    </Pressable>
  );

  return (
    <AppThemeOverride scheme="dark">
      <ThemeProvider value={DarkTheme}>
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: '#111111',
            },
            headerTintColor: '#FFFFFF',
            contentStyle: {
              backgroundColor: '#111111',
            },
          }}
        >
          <Stack.Screen
            name="login"
            options={{
              title: 'Log In',
              headerLeft: () => renderBackButton('login'),
            }}
          />

          <Stack.Screen
            name="register"
            options={{
              title: 'Create Account',
              headerLeft: () => renderBackButton('register'),
            }}
          />
        </Stack>
      </ThemeProvider>
    </AppThemeOverride>
  );
}

const styles = StyleSheet.create({
  backButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 8,
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '300',
    lineHeight: 38,
  },
});
