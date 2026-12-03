// RESTAURANT DETAIL SCREEN
// Shows the selected restaurant and is the only place journal entries are edited.
// The user picks Visited ('tried') or Interested ('want_to_try'), writes notes, and taps
// Save: POST /journal for a new entry, PATCH /journal/{id} with only the changed fields
// for an existing one. "Remove from journal" (after a confirmation) sends DELETE.
// The existing entry, if any, comes from GET /journal (through useJournal), matched by
// placeId, because nearby results don't fill in journal_status yet.
//
// The API contract does not define a single-restaurant GET endpoint.
// The map screen passes the selected restaurant in; placeId alone can't be looked up.

import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking, // NEW: Open the browser and the device's mapping application.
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

import {
  createJournalEntry,
  deleteJournalEntry,
  updateJournalEntry,
  type JournalChanges,
} from '@/api/journal';
import { ApiError, type JournalEntry, type JournalStatus } from '@/api/types';
import { notifyJournalChanged, useJournal } from '@/hooks/use-journal';
import { STATUS_COLORS, STATUS_LABELS } from '@/utils/journal-groups';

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

// The statuses the contract allows. "No entry" is shown as NOT_IN_JOURNAL, not picked.
const STATUS_OPTIONS: JournalStatus[] = ['tried', 'want_to_try'];
const NOT_IN_JOURNAL = 'Not in your journal';
const NOT_IN_JOURNAL_COLOR = '#555555';

const errorMessage = (e: unknown, fallback: string) =>
  e instanceof ApiError ? e.message : fallback;

export default function RestaurantScreen() {
  const params = useLocalSearchParams<RestaurantParams>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const restaurantName = useMemo(
    () => (typeof params.name === 'string' && params.name.trim() ? params.name : 'Restaurant Name'),
    [params.name],
  );

  // The route should always carry a placeId; avoid treating display names as identity.
  const placeId = typeof params.placeId === 'string' ? params.placeId : '';

  // This restaurant's saved entry, if the user has one.
  const journal = useJournal();
  const entry = journal.entries.find((e) => e.place_id === placeId) ?? null;

  // The form starts from the saved entry, and starts over whenever that entry changes:
  // once the journal loads, and after each save or removal reloads it.
  const [formSource, setFormSource] = useState<JournalEntry | null>(null);
  const [status, setStatus] = useState<JournalStatus | null>(null);
  const [notes, setNotes] = useState('');
  if (entry !== formSource) {
    setFormSource(entry);
    setStatus(entry?.status ?? null);
    setNotes(entry?.notes ?? '');
  }

  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Only what differs from the saved entry, so PATCH sends just those fields.
  const changes: JournalChanges = {};
  if (entry && status !== null && status !== entry.status) changes.status = status;
  if (entry && notes !== entry.notes) changes.notes = notes;

  const journalReady = !journal.loading && journal.error === null;
  const canEdit = journalReady && !saving;
  const canSave =
    canEdit && status !== null && (entry === null || Object.keys(changes).length > 0);

  const handleSave = async () => {
    if (!canSave || status === null) return;
    if (!journal.signedIn) {
      Alert.alert('Log in to save', 'Log in to keep a journal.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log in', onPress: () => router.push('/login') },
      ]);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      if (entry) {
        await updateJournalEntry(entry.id, changes);
      } else {
        await createJournalEntry({ place_id: placeId, name: restaurantName, status, notes });
      }
      // Reloads this screen and any other screen showing the journal (My List).
      notifyJournalChanged();
    } catch (e) {
      setSaveError(errorMessage(e, 'Could not save.'));
    } finally {
      setSaving(false);
    }
  };

  const removeEntry = async (id: string) => {
    setSaving(true);
    setSaveError(null);
    try {
      await deleteJournalEntry(id);
      setStatus(null);
      setNotes('');
      // Reloads this screen and any other screen showing the journal (My List).
      notifyJournalChanged();
    } catch (e) {
      setSaveError(errorMessage(e, 'Could not remove.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = () => {
    if (!entry) return;
    Alert.alert('Remove from journal?', 'This deletes your notes too.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void removeEntry(entry.id);
        },
      },
    ]);
  };

  const rating = typeof params.rating === 'string' ? params.rating : '';
  const price = typeof params.price === 'string' ? params.price : '';
  const phone = typeof params.phone === 'string' ? params.phone : '';
  const address = typeof params.address === 'string' ? params.address : '';
  const distance = typeof params.distance === 'string' ? params.distance : '';
  const imageUrl = typeof params.imageUrl === 'string' ? params.imageUrl : '';

  // NEW: The nearby API does not provide a website/menu URL yet.
  // Search by restaurant name instead of inventing a link or an endpoint.
  const openWebsiteSearch = async () => {
    if (!restaurantName || restaurantName === 'Restaurant Name') {
      Alert.alert('Restaurant unavailable', 'No restaurant name was provided.');
      return;
    }

    const query = encodeURIComponent(`${restaurantName} menu website`);
    try {
      await Linking.openURL(`https://www.google.com/search?q=${query}`);
    } catch (error) {
      console.warn('Unable to open browser search:', error);
      Alert.alert('Cannot open browser', 'Please check your browser settings.');
    }
  };

  // NEW: Use the address from the nearby API, falling back to the restaurant name.
  const openMaps = async () => {
    const destination = address.trim() || restaurantName;
    if (!destination || destination === 'Restaurant Name') {
      Alert.alert('Location unavailable', 'No restaurant location was provided.');
      return;
    }

    const query = encodeURIComponent(destination);
    const url = Platform.OS === 'ios'
      ? `https://maps.apple.com/?q=${query}`
      : `geo:0,0?q=${query}`;

    try {
      await Linking.openURL(url);
    } catch (error) {
      // NEW: On Android, use a web Maps URL if no handler accepts geo: URLs.
      if (Platform.OS === 'android') {
        try {
          await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
          return;
        } catch (fallbackError) {
          console.warn('Unable to open Maps fallback:', fallbackError);
        }
      }
      console.warn('Unable to open Maps:', error);
      Alert.alert('Cannot open Maps', 'No compatible maps application was found.');
    }
  };

  const statusLabel = status ? STATUS_LABELS[status] : NOT_IN_JOURNAL;
  const statusColor = status ? STATUS_COLORS[status] : NOT_IN_JOURNAL_COLOR;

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
                  <Text style={styles.imagePlaceholderText}>Restaurant Photo</Text>
                </View>
              )}
            </View>

            <View style={styles.detailsColumn}>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingValue}>{rating || 'Rating:'}</Text>
                <Text style={styles.stars}>{rating ? '★★★★★' : '☆☆☆☆☆'}</Text>
              </View>
              <Text style={styles.detailText}>Price: {price || '?'}</Text>
              <Text style={styles.phoneText}>{phone || 'Phone Unavailable'}</Text>
            </View>
          </View>

          {/* Address and website rows use matching compact heights and centered text. */}
          <View style={styles.contactCard}>
            {/* CHANGED: Address opens Apple Maps (iOS) or the Android maps handler.
                If the API address is empty, search for the restaurant name. */}
            <Pressable
              style={styles.addressRow}
              onPress={() => void openMaps()}
              accessibilityRole="button"
              accessibilityLabel={`Find ${restaurantName} in Maps`}
            >
              <View style={styles.addressTextContainer}>
                <Text style={styles.addressText}>
                  {address || 'Find Restaurant in Maps ↗'}
                </Text>
              </View>
              {distance ? (
                <Text style={styles.distanceText}>{distance} Mi.</Text>
              ) : null}
            </Pressable>
            <View style={styles.contactDivider} />
            {/* CHANGED: No website field is in the current API contract.
                Always open a browser search for the restaurant's name. */}
            <Pressable
              style={styles.websiteRow}
              onPress={() => void openWebsiteSearch()}
              accessibilityRole="button"
              accessibilityLabel={`Search for ${restaurantName} Website`}
            >
              <Text style={styles.websiteText}>Find Website ↗</Text>
            </Pressable>
          </View>

          {/* JOURNAL: nothing is saved until Save. Hidden if there's no placeId to save under. */}
          {placeId ? (
            <>
              {journal.error ? (
                <View style={styles.messageRow}>
                  <Text style={styles.errorText}>{journal.error}</Text>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={journal.reload}
                    accessibilityRole="button"
                  >
                    <Text style={styles.secondaryButtonText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.journalSection}>
                <Text style={styles.sectionLabel}>Journal</Text>
                {/* NEW: The counter has its own footer inside the bordered journal box.
                    This guarantees that the notes cannot overlap the counter. */}
                <View style={styles.journalInputContainer}>
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    editable={canEdit}
                    style={[styles.journalInput, !canEdit && styles.disabled]}
                    placeholder="Write about your experience... What did you order? Did you like it? Anything you want to remember?"
                    placeholderTextColor="#888888"
                    multiline
                    textAlignVertical="top"
                    maxLength={5000}
                    accessibilityLabel="Journal notes"
                  />
                  {/* NEW: Live character count in the lower-right corner. */}
                  <Text
                    style={[
                      styles.characterCounter,
                      notes.length >= 5000 && styles.characterCounterLimit,
                    ]}
                    accessibilityLabel={`${notes.length} of 5000 characters used`}
                  >
                    {notes.length.toLocaleString()} / 5,000
                  </Text>
                </View>
              </View>

              <Pressable
                style={[
                  styles.statusButton,
                  { backgroundColor: statusColor },
                  !canEdit && styles.disabled,
                ]}
                onPress={() => setStatusMenuVisible(true)}
                disabled={!canEdit}
                accessibilityRole="button"
                accessibilityLabel={`Journal status: ${statusLabel}. Change status`}
              >
                <Text style={styles.statusButtonText}>{statusLabel}</Text>
                <Text style={styles.statusChevron}>⌄</Text>
              </Pressable>

              <View style={styles.actionRow}>
                <Pressable
                  style={[styles.saveButton, !canSave && styles.disabled]}
                  onPress={() => {
                    void handleSave();
                  }}
                  disabled={!canSave}
                  accessibilityRole="button"
                  accessibilityLabel="Save"
                >
                  <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save'}</Text>
                </Pressable>
                {entry ? (
                  <Pressable
                    style={[styles.secondaryButton, !canEdit && styles.disabled]}
                    onPress={confirmRemove}
                    disabled={!canEdit}
                    accessibilityRole="button"
                  >
                    <Text style={styles.removeButtonText}>Remove From Journal</Text>
                  </Pressable>
                ) : null}
              </View>

              {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
            </>
          ) : null}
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
            <Text style={styles.statusMenuTitle}>Journal Status</Text>
            {STATUS_OPTIONS.map((option) => (
              <Pressable
                key={option}
                style={styles.statusOption}
                onPress={() => {
                  setStatus(option);
                  setStatusMenuVisible(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={STATUS_LABELS[option]}
              >
                <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[option] }]} />
                <Text style={styles.statusOptionText}>{STATUS_LABELS[option]}</Text>
                {status === option ? <Text style={styles.selectedCheck}>✓</Text> : null}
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
    // A fixed height, not minHeight: the image's '100%' needs a definite height to fill.
    // With only minHeight, iOS sizes the photo by its own proportions and a tall Google
    // photo stretches this row (and the page) past the screen.
    height: 142,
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
    color: '#42baff',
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
    alignItems: 'flex-start', 
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  websiteText: {
    color: '#42baff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
  },
  journalSection: {
    gap: 7,
  },
  sectionLabel: {
    color: '#aaaaaa',
    fontSize: 14,
    fontWeight: '600',
  },
  journalInputContainer: {
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 5,
    backgroundColor: '#151515',
    overflow: 'hidden',
  },
  journalInput: {
    minHeight: 116,
    color: '#ffffff',
    fontSize: 14,
    paddingHorizontal: 11,
    paddingTop: 11,
    paddingBottom: 5,
    backgroundColor: 'transparent',
  },
  characterCounter: {
    alignSelf: 'flex-end',
    color: '#888888',
    fontSize: 12,
    fontWeight: '500',
    marginRight: 11,
    marginBottom: 9,
    marginTop: 3,
  },
  characterCounterLimit: {
    color: '#f87171',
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
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  saveButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#888888',
    backgroundColor: '#252525',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 44,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#555555',
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#aaaaaa',
    fontSize: 13,
  },
  removeButtonText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '600',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorText: {
    flexShrink: 1,
    color: '#f87171',
    fontSize: 13,
  },
  disabled: {
    opacity: 0.5,
  },
});
