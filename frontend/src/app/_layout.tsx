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

import { AuthProvider } from '@/context/auth-context';
import { NearbyRestaurantsProvider } from '@/context/nearby-restaurants-context';
import { SearchRadiusProvider } from '@/context/SearchRadiusContext';

// Open on the tabs. Without this, expo-router 58 can start on the (auth) group.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        {/* Search radius and origin, shared by the map and search screens. */}
        <SearchRadiusProvider>
          {/* One nearby-restaurants request, shared by the map and search screens. */}
          <NearbyRestaurantsProvider>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="search" options={{ headerShown: false }} />
              <Stack.Screen name="restaurant/[placeId]" options={{ title: 'Restaurant' }} />
            </Stack>
          </NearbyRestaurantsProvider>
        </SearchRadiusProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
