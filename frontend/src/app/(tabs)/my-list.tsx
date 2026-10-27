// MY LIST SCREEN (journal list)
// TODO: Build the "My List" screen.
// Call GET /journal.
// Display the user's journal entries.
// Allow the user to select an entry for editing (journal-entry).
// Use JournalEntryCard for individual entries if appropriate.

import { Link } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';

export default function MyListScreen() {
  return (
    <PlaceholderScreen title="My List">
      <Link href={{ pathname: '/journal-entry', params: { id: 'sample-entry-id' } }}>
        <ThemedText type="linkPrimary">Edit a sample entry</ThemedText>
      </Link>
      // remove this link once the real MyListScreen is implemented. It is only here to allow navigation to the journal-entry screen for preview purposes.
      <Link href="/login">
        <ThemedText type="linkPrimary">Log In</ThemedText>
      </Link>
    </PlaceholderScreen>
  );
}
