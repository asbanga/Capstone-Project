// MY LIST SCREEN (journal list)
// TODO: Build the "My List" screen.
// Call GET /journal.
// Display the user's journal entries.
// Allow the user to select an entry for editing (journal-entry).
// Use JournalEntryCard for individual entries if appropriate.



import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

// --------------------------------------------------
// MOCK RESTAURANT DATA
//
// Restaurant name is the journaling identity.
// Physical location/address is intentionally excluded.
//
// Backend integration:
// Replace this array with Google Places results.
// --------------------------------------------------

interface Restaurant {
  id: string;
  name: string;
}

const mockRestaurants: Restaurant[] = [
  { id: '1', name: "Arby's" },
  { id: '2', name: 'Baha Burger' },
  { id: '3', name: 'Big Bad Breakfast' },
  { id: '4', name: 'Bistro V' },
  { id: '5', name: "Captain D's" },
  { id: '6', name: "Chili's" },
];

// --------------------------------------------------
// MAIN SCREEN
// --------------------------------------------------

export default function MyListScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Filter restaurants based on search query.

  const filteredRestaurants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return mockRestaurants;
    }

    return mockRestaurants.filter((restaurant) =>
      restaurant.name.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  // Group restaurants alphabetically.

  const groupedRestaurants = useMemo(() => {
    const groups: Record<string, Restaurant[]> = {};

    filteredRestaurants.forEach((restaurant) => {
      const letter = restaurant.name[0].toUpperCase();

      if (!groups[letter]) {
        groups[letter] = [];
      }

      groups[letter].push(restaurant);
    });

    return Object.entries(groups).sort(([a], [b]) =>
      a.localeCompare(b)
    );
  }, [filteredRestaurants]);

  // Navigate using the restaurant name.
  // All physical locations with the same restaurant name
  // will share the same journal identity.

  const selectRestaurant = (restaurant: Restaurant) => {
    Keyboard.dismiss();

    router.push({
      pathname: '/journal-entry',
      params: {
        restaurantName: restaurant.name,
      },
    });
  };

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

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            ref={searchRef}
            style={styles.searchInput}
            placeholder="Search restaurants..."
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
      </View>

      {/* ADD NEW ENTRY */}

      <Pressable
        style={styles.addButton}
        onPress={() => searchRef.current?.focus()}
      >
        <Text style={styles.addButtonText}>+ Add New Entry</Text>
      </Pressable>

      {/* RESTAURANT LIST */}

      <FlatList
        data={groupedRestaurants}
        keyExtractor={([letter]) => letter}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No matching restaurants found.
            </Text>
            <Text style={styles.emptySubtext}>
              Select a restaurant from the search results to create an entry.
            </Text>
          </View>
        }
        renderItem={({ item: [letter, restaurants] }) => (
          <View style={styles.groupContainer}>

            {/* DECORATIVE ALPHABET INDICATOR */}

            <View style={styles.sectionHeader}>
              <View style={styles.sectionDash} />
              <Text style={styles.sectionLetter}>{letter}</Text>
              <View style={styles.sectionDash} />
            </View>

            {restaurants.map((restaurant) => (
              <Pressable
                key={restaurant.id}
                style={({ pressed }) => [
                  styles.restaurantItem,
                  pressed && styles.restaurantPressed,
                ]}
                onPress={() => selectRestaurant(restaurant)}
              >
                <Text style={styles.restaurantName}>
                  {restaurant.name}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      />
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

  // Restaurant list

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

  // Restaurant items

  restaurantItem: {
    //width: '90%',
    //alignSelf: 'center',
    minHeight: 42,
    borderWidth: 1,
    borderColor: '#888888',
    backgroundColor: '#171717',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 3,
    marginHorizontal: 15,
  },

  restaurantPressed: {
    backgroundColor: '#343434',
  },

  restaurantName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },

  // Empty search results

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
});
