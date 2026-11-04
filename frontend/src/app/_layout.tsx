// ROOT LAYOUT
// Replaces scaffold A's AppNavigator. Every file in src/app/ is a route.
//
// TODO: Switch between:
// 1. Authentication screens, (auth)/, when the user is not logged in.
// 2. Main application screens, (tabs)/ and the pushed screens below, when logged in.
// Wrap the Stack in the AuthProvider from src/context/auth-context.tsx and use
// <Stack.Protected guard={...}> around each group. Until auth exists, every route is
// reachable so screens can be built against sample data.
//
// Do not put API request logic in this file.



import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { SearchRadiusProvider } from '@/context/SearchRadiusContext';
import { AuthProvider } from '@/context/AuthContext';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SearchRadiusProvider>
        {/* Authentication state is shared across all screens. */}
        <AuthProvider>
          <Stack>
            <Stack.Screen
              name="(tabs)"
              options={{ headerShown: false }}
            />

            <Stack.Screen
              name="(auth)"
              options={{ headerShown: false }}
            />

            <Stack.Screen
              name="search"
              options={{ headerShown: false }}
            />

            <Stack.Screen
              name="restaurant/[placeId]"
              options={{ title: 'Restaurant' }}
            />

            <Stack.Screen
              name="journal-entry"
              options={{
                title: 'Journal Entry',
                presentation: 'modal',
              }}
            />
          </Stack>
        </AuthProvider>
      </SearchRadiusProvider>
    </ThemeProvider>
  );
}
