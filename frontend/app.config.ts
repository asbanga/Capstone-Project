// Values that differ per developer or are secret come from .env (git-ignored; see
// .env.example). Expo CLI loads .env automatically. Static settings stay in app.json.
// Never use EXPO_PUBLIC_* for secrets, and never add a Google Places key here: the app
// calls our backend, which calls Google.
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Hot Food Near You',
  slug: config.slug ?? 'hot-food-near-you',
  plugins: [
    ...(config.plugins ?? []),
    // Android only. iOS has no key, so it uses Apple Maps. Restrict this key in GCP to
    // the Maps SDK for Android, the app's package name, and its SHA-1.
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY }],
  ],
  extra: {
    ...config.extra,
    apiBaseUrl: process.env.API_BASE_URL ?? 'http://localhost:8000/api/v1',
    useMockApi: process.env.USE_MOCK_API !== 'false',
  },
});
