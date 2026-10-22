// MAP SCREEN
// TODO: Build the main restaurant map screen.
//
// Responsibilities:
// - Request the user's location using src/utils/location.ts.
// - Call GET /restaurants/nearby.
// - Display restaurant results on a map.
// - Use RestaurantMarker and/or RestaurantCard as needed.
// - Pass the selected restaurant to restaurant/[placeId].
//
// This is the core application screen.

import { Link } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';

export default function MapScreen() {
  return (
    <PlaceholderScreen title="Map Test">
      <Link href="/restaurant/sample-place-id">
        <ThemedText type="linkPrimary">Open a sample restaurant</ThemedText>
      </Link>
      <Link href="/login">
        <ThemedText type="linkPrimary">Log in</ThemedText>
      </Link>
    </PlaceholderScreen>
  );
}
