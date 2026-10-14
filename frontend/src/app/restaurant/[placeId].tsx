// RESTAURANT DETAIL SCREEN
// TODO: Display the selected restaurant.
// Allow the user to mark it as "want_to_try" or "tried".
// Allow the user to add or edit notes as appropriate.
// Call the journal API when the user saves changes.
//
// The API contract does not define a single-restaurant GET endpoint.
// The map screen passes the selected restaurant in; placeId alone can't be looked up.

import { Link, useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';

export default function RestaurantDetailScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  return (
    <PlaceholderScreen title="Restaurant">
      <ThemedText type="code">{placeId}</ThemedText>
      <Link href={{ pathname: '/journal-entry', params: { placeId } }}>
        <ThemedText type="linkPrimary">Add to my list</ThemedText>
      </Link>
    </PlaceholderScreen>
  );
}
