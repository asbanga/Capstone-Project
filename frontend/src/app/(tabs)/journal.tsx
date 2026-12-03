/**
 * Journal Screen
 *
 * Displays the signed-in user's saved restaurant journal entries,
 * retrieved from the backend through the useJournal hook.
 *
 * Responsibilities:
 * - Retrieve and display account-specific journal entries.
 * - Refresh journal data whenever the tab receives focus.
 * - Filter entries by restaurant name using the search field.
 * - Organize matching restaurants into alphabetical groups.
 * - Display each restaurant's current journal status.
 * - Navigate to restaurant details for viewing or editing an entry.
 * - Handle loading, error, empty-journal, and signed-out states.
 *
 * Journal entries are created, updated, and deleted from the
 * restaurant details screen rather than directly from this tab.
 *
 * The restaurant details route receives the selected place_id and
 * restaurant name. Other restaurant information is not included
 * because the API does not provide a single-restaurant lookup endpoint.
 *
 * SafeAreaView keeps the screen header below system status bars and
 * display cutouts on Android and iOS.
 */

import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { JournalEntry } from '@/api/types';
import { useJournal } from '@/hooks/use-journal';
import { groupEntriesByLetter, STATUS_COLORS, STATUS_LABELS } from '@/utils/journal-groups';

export default function MyListScreen() {
  const { entries, loading, error, signedIn, reload } = useJournal();
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const groupedEntries = useMemo(
    () => groupEntriesByLetter(entries, searchQuery),
    [entries, searchQuery],
  );

    // Journal entries contain the place ID and saved restaurant name, but not
  // the full restaurant details needed to populate every field on the next screen.
  const openEntry = (entry: JournalEntry) => {
    Keyboard.dismiss();
    router.push({
      pathname: '/restaurant/[placeId]',
      params: { placeId: entry.place_id, name: entry.name },
    });
  };

  // Select the appropriate screen state before rendering the journal list.
  let message: React.ReactNode = null;
  if (!signedIn && !loading) {
    message = (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Log in to see your journal</Text>
        <Pressable
          style={styles.messageButton}
          onPress={() => router.push('/login')}
          accessibilityRole="button"
        >
          <Text style={styles.messageButtonText}>Log in</Text>
        </Pressable>
      </View>
    );
  } else if (error) {
    message = (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{error}</Text>
        <Pressable style={styles.messageButton} onPress={reload} accessibilityRole="button">
          <Text style={styles.messageButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  } else if (loading && entries.length === 0) {
    message = (
      <View style={styles.emptyContainer}>
        <ActivityIndicator color="#FFFFFF" accessibilityLabel="Loading journal" />
      </View>
    );
  } else if (entries.length === 0) {
    message = (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Your journal is empty.</Text>
        <Text style={styles.emptySubtext}>
          Find restaurants on the map and save them here.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.navigate('/')}
          accessibilityLabel="Back to map"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        {signedIn && (
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>⌕</Text>

            <TextInput
              style={styles.searchInput}
              placeholder="Search your journal..."
              placeholderTextColor="#888"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />

            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery('')}
                style={styles.clearButton}
                accessibilityLabel="Clear search"
              >
                <Text style={styles.clearText}>×</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* New entries begin by selecting a restaurant from the Map screen. */}
      {signedIn && (
        <Pressable
          style={styles.addButton}
          onPress={() => router.navigate('/')}
          accessibilityRole="button"
        >
          <Text style={styles.addButtonText}>Find a restaurant on the map</Text>
        </Pressable>
      )}

      {message ?? (
        <FlatList
          data={groupedEntries}
          keyExtractor={([letter]) => letter}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No matching restaurants found.</Text>
            </View>
          }
          renderItem={({ item: [letter, group] }) => (
            <View style={styles.groupContainer}>

              <View style={styles.sectionHeader}>
                <View style={styles.sectionDash} />
                <Text style={styles.sectionLetter}>{letter}</Text>
                <View style={styles.sectionDash} />
              </View>

              {group.map((entry) => (
                <Pressable
                  key={entry.id}
                  style={({ pressed }) => [
                    styles.restaurantItem,
                    pressed && styles.restaurantPressed,
                  ]}
                  onPress={() => openEntry(entry)}
                >
                  <Text style={styles.restaurantName}>{entry.name}</Text>
                  <Text style={[styles.statusLabel, { color: STATUS_COLORS[entry.status] }]}>
                    {STATUS_LABELS[entry.status]}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
    paddingHorizontal: 10,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 14,
    marginBottom: 22,
    gap: 8,
  },

  backButton: {
    width: 32,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 38,
    lineHeight: 40,
    fontWeight: '300',
  },

  searchContainer: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#999999',
    borderRadius: 4,
    backgroundColor: '#191919',
    paddingHorizontal: 8,
    marginRight: 15,
  },

  searchIcon: {
    color: '#36A9FF',
    fontSize: 22,
    marginRight: 6,
  },

  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 4,
  },

  clearButton: {
    paddingHorizontal: 5,
  },

  clearText: {
    color: '#AAAAAA',
    fontSize: 20,
  },

  addButton: {
    height: 40,
    borderWidth: 1,
    borderColor: '#999999',
    backgroundColor: '#191919',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    marginHorizontal: 15,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  listContent: {
    paddingBottom: 30,
  },

  groupContainer: {
    marginBottom: 12,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
    gap: 12,
  },

  sectionLetter: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
  },

  sectionDash: {
    flex: 1,
    height: 1,
    backgroundColor: '#777777',
    opacity: 0.7,
  },

  restaurantItem: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: '#888888',
    backgroundColor: '#171717',
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 3,
    marginHorizontal: 15,
  },

  restaurantPressed: {
    backgroundColor: '#343434',
  },

  restaurantName: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },

  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
  },

  emptyContainer: {
    padding: 24,
    alignItems: 'center',
  },

  emptyText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },

  emptySubtext: {
    color: '#999999',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },

  messageButton: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#999999',
    backgroundColor: '#191919',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },

  messageButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
