// MY LIST SCREEN (journal list)
// The signed-in user's journal entries from GET /journal (through useJournal), grouped
// A–Z with a search box. Reloads every time the tab comes into view, so edits made on
// the restaurant screen show up. Tapping an entry opens restaurant/[placeId], which is
// the only place entries are added, changed, or removed. New entries start from the map.

import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import type { JournalEntry } from '@/api/types';
import { useJournal } from '@/hooks/use-journal';
import { groupEntriesByLetter, STATUS_COLORS, STATUS_LABELS } from '@/utils/journal-groups';

// --------------------------------------------------
// MAIN SCREEN
// --------------------------------------------------

export default function MyListScreen() {
  const { entries, loading, error, signedIn, reload } = useJournal();
  const [searchQuery, setSearchQuery] = useState('');
  const [text,setText] = useState('')

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const groupedEntries = useMemo(
    () => groupEntriesByLetter(entries, searchQuery),
    [entries, searchQuery],
  );

  // The restaurant screen finds this entry in the journal by placeId. Only the name
  // can be passed along: there's no endpoint to look up the rest of a restaurant's details.
  const openEntry = (entry: JournalEntry) => {
    Keyboard.dismiss();
    router.push({
      pathname: '/restaurant/[placeId]',
      params: { placeId: entry.place_id, name: entry.name },
    });
  };

  // What goes under the header when there are no entries to list.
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
    <SafeAreaView style={styles.container}>

      {/* HEADER */}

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

      {/* ADD NEW ENTRY: entries start from a restaurant on the map */}

      {signedIn && (
        <Pressable
          style={styles.addButton}
          onPress={() => router.navigate('/')}
          accessibilityRole="button"
        >
          <Text style={styles.addButtonText}>Find a restaurant on the map</Text>
        </Pressable>
      )}

      {/* JOURNAL LIST */}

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

              {/* DECORATIVE ALPHABET INDICATOR */}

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
                  onLongPress={() => <TextInput placeholder = {entry.name} placeholderTextColor='#fff' value={text} onChangeText={setText} maxLength={70} style = {styles.textcolor}></TextInput>}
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

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
    paddingHorizontal: 10,
  },

  // Header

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

  // Add entry button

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

  // Journal list

  listContent: {
    paddingBottom: 30,
  },

  groupContainer: {
    marginBottom: 12,
  },

  // Alphabet indicator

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

  // Journal entries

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

  // Loading, empty, error, and signed-out messages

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
  textcolor: {
    color: '#fff',
  }
});
