/**
 * Root Application Layout
 *
 * Defines the application's primary navigation stack and initializes
 * the shared providers required by its screens.
 *
 * Responsibilities:
 * - Initialize AuthProvider for user authentication and session state.
 * - Apply the system's light or dark theme to the navigation stack.
 * - Share search radius and location coordinates through SearchRadiusProvider.
 * - Share nearby restaurant data through NearbyRestaurantsProvider.
 * - Register the main tabs, authentication screens, search screen, and
 *   restaurant details route.
 *
 * Expo Router automatically registers screens based on files in src/app/.
 * The (tabs) route group serves as the application's initial destination.
 *
 * Authentication state is managed by AuthProvider, but navigation routes
 * are not currently restricted using Stack.Protected. Screens handle
 * authentication requirements individually where needed.
 *
 * API requests and screen-specific behavior are managed by their
 * respective services, contexts, and components.
 */

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { AuthProvider } from '@/context/auth-context';
import { NearbyRestaurantsProvider } from '@/context/nearby-restaurants-context';
import { SearchRadiusProvider } from '@/context/SearchRadiusContext';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        {/* Share location coordinates and search radius between Map and Search. */}
        <SearchRadiusProvider>
          {/* Share nearby restaurant results to avoid duplicate requests. */}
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
