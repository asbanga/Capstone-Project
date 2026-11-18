// MY LIST SCREEN (journal list)
// TODO: Build the "My List" screen.
// Call GET /journal.
// Display the user's journal entries.
// Allow the user to select an entry for editing (journal-entry).
// Use JournalEntryCard for individual entries if appropriate.

import { Link } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';
import ResturantCard from '@/components/restaurant-card';

export default function MyListScreen() {
  return (
    <PlaceholderScreen title="My List">
      <Link href={{ pathname: '/journal-entry', params: { id: 'sample-entry-id' } }}>
        <ThemedText type="linkPrimary">Edit a sample entry</ThemedText>
      </Link>
      <ResturantCard name = 'Mcdonalds' hours = '10:00' number = '504-059' address = '207 aw' value={3}>
        
      </ResturantCard>
    </PlaceholderScreen>
  );
}
