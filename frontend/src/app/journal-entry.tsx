// JOURNAL ENTRY SCREEN
// TODO: Build the add/edit journal entry UI.
// Allow the user to set the status and add/edit notes.
// Use POST /journal for new entries (opened with a placeId param).
// Use PATCH /journal/{id} for existing entries (opened with an id param).

import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';

import JournalEntryCard from '@/components/journal-entry-card';


export default function JournalEntryScreen() {
  const { id, placeId } = useLocalSearchParams<{ id?: string; placeId?: string }>();
  return (
    <PlaceholderScreen title={id ? 'Edit Entry' : 'New Entry'}>
      <ThemedText type="code">{id ?? placeId}</ThemedText>
    </PlaceholderScreen>
  );
}
