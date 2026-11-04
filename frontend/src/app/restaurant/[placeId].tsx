// RESTAURANT DETAIL SCREEN
// TODO: Display the selected restaurant.
// Allow the user to mark it as "want_to_try" or "tried".
// Allow the user to add or edit notes as appropriate.
// Call the journal API when the user saves changes.
//
// The API contract does not define a single-restaurant GET endpoint.
// The map screen passes the selected restaurant in; placeId alone can't be looked up.

import { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The API contract does not expose GET /restaurants/{place_id}.
// Map and Search pass the fields already returned by GET /restaurants/nearby.
// placeId identifies the selected restaurant for subsequent journal API calls.
// Values below are presentation data, not a new backend response contract.
type RestaurantParams = {
  placeId?: string;
  name?: string;
  rating?: string;
  price?: string;
  phone?: string;
  address?: string;
  distance?: string;
  website?: string;
  imageUrl?: string;
  journalStatus?: string;
  demoStatus?: string;
};

type RestaurantStatus = 'unvisited' | 'visited' | 'interested' | 'excluded';

const STATUS_OPTIONS: { value: RestaurantStatus; label: string; color: string }[] = [
  { value: 'unvisited', label: 'Unvisited', color: '#16a34a' },
  { value: 'visited', label: 'Visited', color: '#268bd2' },
  { value: 'interested', label: 'Interested', color: '#eab308' },
  { value: 'excluded', label: 'Excluded', color: '#991b1b' },
];

export default function RestaurantScreen() {
  const params = useLocalSearchParams<RestaurantParams>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const restaurantName = useMemo(
    () => (typeof params.name === 'string' && params.name.trim() ? params.name : 'Restaurant Name'),
    [params.name],
  );

  // NEW: initialize the demo selector from the status sent by Map/Search.
  // The contract only allows null, 'want_to_try', or 'tried'.
  const [status, setStatus] = useState<RestaurantStatus>(() =>
    params.demoStatus === 'excluded' ? 'excluded' :
    params.journalStatus === 'tried' ? 'visited' :
    params.journalStatus === 'want_to_try' ? 'interested' : 'unvisited'
  );
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [notes, setNotes] = useState('');

  const rating = typeof params.rating === 'string' ? params.rating : '';
  const price = typeof params.price === 'string' ? params.price : '';
  const phone = typeof params.phone === 'string' ? params.phone : '';
  const address = typeof params.address === 'string' ? params.address : '';
  const distance = typeof params.distance === 'string' ? params.distance : '';
  const website = typeof params.website === 'string' ? params.website : '';
  const imageUrl = typeof params.imageUrl === 'string' ? params.imageUrl : '';

  const selectedStatus = STATUS_OPTIONS.find((option) => option.value === status)!;

  // The route should always carry a placeId; avoid treating display names as identity.
  const placeId = typeof params.placeId === 'string' ? params.placeId : '';

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header: full-page route with back navigation to the originating screen. */}
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Text style={styles.backIcon}>‹</Text>
            </Pressable>
            <Text style={styles.restaurantTitle} numberOfLines={2}>
              {restaurantName}
            </Text>
            <Pressable
              onPress={() => router.back()}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close restaurant page"
            >
              <Text style={styles.closeIcon}>×</Text>
            </Pressable>
          </View>

          {/* Compact image/details row. The detail column distributes content evenly. */}
          <View style={styles.summaryRow}>
            <View style={styles.imageContainer}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.restaurantImage} resizeMode="cover" />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.imagePlaceholderIcon}>⌂</Text>
                  <Text style={styles.imagePlaceholderText}>Restaurant photo</Text>
                </View>
              )}
            </View>

            <View style={styles.detailsColumn}>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingValue}>{rating || '—'}</Text>
                <Text style={styles.stars}>{rating ? '★★★★★' : '☆☆☆☆☆'}</Text>
              </View>
              <Text style={styles.detailText}>Price: {price || '—'}</Text>
              <Text style={styles.phoneText}>{phone || 'Phone unavailable'}</Text>
            </View>
          </View>

          {/* Address and website rows use matching compact heights and centered text. */}
          <View style={styles.contactCard}>
            <View style={styles.addressRow}>
              <View style={styles.addressTextContainer}>
                <Text style={styles.addressText}>
                  {address || 'Address unavailable'}
                </Text>
              </View>
              {distance ? (
                <Text style={styles.distanceText}>{distance} Mi.</Text>
              ) : null}
            </View>
            <View style={styles.contactDivider} />
            <View style={styles.websiteRow}>
              <Text style={styles.websiteText}>
                {website || 'Website unavailable'}
              </Text>
            </View>
          </View>

          {/* DEMO ONLY: Notes are local state; not saved to the backend.
              GET /journal and POST/PATCH /journal are the contracted integration points. */}
          <View style={styles.journalSection}>
            <Text style={styles.sectionLabel}>Journal</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              style={styles.journalInput}
              placeholder="Add your notes about this restaurant..."
              placeholderTextColor="#888888"
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* DEMO ONLY: Status changes are local. The contract supports only
              'want_to_try', 'tried' and null. Excluded needs backend agreement. */}
          <Pressable
            style={[styles.statusButton, { backgroundColor: selectedStatus.color }]}
            onPress={() => setStatusMenuVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={`Restaurant status: ${selectedStatus.label}. Change status`}
          >
            <Text style={styles.statusButtonText}>{selectedStatus.label}</Text>
            <Text style={styles.statusChevron}>⌄</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={statusMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStatusMenuVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setStatusMenuVisible(false)}>
          <View style={styles.statusMenu}>
            <Text style={styles.statusMenuTitle}>Restaurant Status</Text>
            {STATUS_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={styles.statusOption}
                onPress={() => {
                  setStatus(option.value);
                  setStatusMenuVisible(false);
                }}
              >
                <View style={[styles.statusDot, { backgroundColor: option.color }]} />
                <Text style={styles.statusOptionText}>{option.label}</Text>
                {status === option.value ? <Text style={styles.selectedCheck}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#111111',
  },
  keyboardAvoiding: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    gap: 18,
  },
  header: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 32,
    height: 40,
    justifyContent: 'center',
  },
  backIcon: {
    color: '#42baff',
    fontSize: 34,
    lineHeight: 38,
  },
  restaurantTitle: {
    flex: 1,
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '600',
    marginLeft: 5,
  },
  closeButton: {
    width: 34,
    height: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  closeIcon: {
    color: '#aaaaaa',
    fontSize: 29,
    lineHeight: 32,
  },
  summaryRow: {
    minHeight: 142,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
  },
  imageContainer: {
    width: '40%',
    maxWidth: 155,
    minHeight: 142,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#242424',
  },
  restaurantImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    padding: 8,
  },
  imagePlaceholderIcon: {
    color: '#777777',
    fontSize: 30,
  },
  imagePlaceholderText: {
    color: '#888888',
    fontSize: 11,
  },
  detailsColumn: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  ratingValue: {
    color: '#ffffff',
    fontSize: 27,
    fontWeight: '700',
  },
  stars: {
    color: '#42baff',
    fontSize: 15,
    letterSpacing: 0.5,
  },
  detailText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  phoneText: {
    color: '#42baff',
    fontSize: 14,
    fontWeight: '600',
  },
  contactCard: {
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 5,
    overflow: 'hidden',
  },
  addressRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 10,
  },
  addressTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  addressText: {
    color: '#ffffff',
    fontSize: 13,
    lineHeight: 18,
  },
  distanceText: {
    color: '#42baff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  contactDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#777777',
  },
  websiteRow: {
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  websiteText: {
    color: '#42baff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  journalSection: {
    gap: 7,
  },
  sectionLabel: {
    color: '#aaaaaa',
    fontSize: 14,
    fontWeight: '600',
  },
  journalInput: {
    minHeight: 116,
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 5,
    color: '#ffffff',
    fontSize: 14,
    padding: 11,
    backgroundColor: '#151515',
  },
  statusButton: {
    minHeight: 44,
    borderRadius: 5,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  statusChevron: {
    color: '#ffffff',
    fontSize: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  statusMenu: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#202020',
    borderColor: '#555555',
    borderWidth: 1,
    borderRadius: 9,
    padding: 12,
  },
  statusMenuTitle: {
    color: '#aaaaaa',
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  statusOption: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    gap: 11,
  },
  statusDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  statusOptionText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  selectedCheck: {
    color: '#42baff',
    fontSize: 17,
    fontWeight: '700',
  },
});
