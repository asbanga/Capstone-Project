/**
 * Restaurant Search Screen
 *
 * Provides a list-based alternative to the Map screen for discovering
 * nearby restaurants and navigating to their details.
 *
 * Responsibilities:
 * - Display nearby restaurants provided by the shared useNearby context.
 * - Filter results by restaurant name, category, distance, and journal status.
 * - Synchronize the search radius with the Map screen through SearchRadiusContext.
 * - Support preset and custom search distances up to 50 miles.
 * - Track recently selected restaurants within the current screen session.
 * - Display loading, error, empty-result, and mock-data states.
 * - Navigate to restaurant details using the selected restaurant's Place ID.
 *
 * The Map and Search screens share restaurant data, so opening Search does
 * not trigger a separate request. Journal statuses are associated with
 * the signed-in user's saved entries when available.
 *
 * Recent history is maintained in local component state and is not
 * persisted across screen remounts or application restarts.
 */

import { useMemo, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNearby } from '@/context/nearby-restaurants-context';
import { isMockApi } from '@/hooks/use-nearby-restaurants';
import { restaurantRouteParams } from '@/services/restaurant-source';
import type { RestaurantView } from '@/types/restaurant';
import { DISTANCES, MAX_DISTANCE, useSearchRadius } from '@/context/SearchRadiusContext';

type StatusFilter = 'all' | 'visited' | 'unvisited' | 'interested';
const STATUSES: { label: string; value: StatusFilter }[] = [
  { label: 'All (Default)', value: 'all' },
  { label: 'Visited', value: 'visited' },
  { label: 'Unvisited', value: 'unvisited' },
  { label: 'Interested', value: 'interested' },
];

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { distance, setDistance } = useSearchRadius();
  const { restaurants, loading, error } = useNearby();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [menu, setMenu] = useState<'distance' | 'status' | null>(null);
  const [customVisible, setCustomVisible] = useState(false);
  const [customText, setCustomText] = useState(String(distance));
  const [recentIds, setRecentIds] = useState<string[]>([]);

  // Apply all active filters and sort matching restaurants by proximity.
  // Journal status values determine whether a restaurant is considered
  // visited, interested, or unvisited.
  const matches = useMemo(() => restaurants.filter(restaurant =>
    restaurant.distance_miles <= distance &&
    (status === 'all' || (status === 'visited' ? restaurant.journal_status === 'tried' :
      status === 'interested' ? restaurant.journal_status === 'want_to_try' :
        restaurant.journal_status === null)) &&
    (restaurant.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      (restaurant.category ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  ).sort((a, b) => a.distance_miles - b.distance_miles), [restaurants, distance, status, query]);

  // Show recently selected restaurants separately when they still match
  // the active filters. All remaining matches appear in search results.
  const history = recentIds.map(id => matches.find(r => r.place_id === id)).filter((r): r is RestaurantView => Boolean(r));
  const other = matches.filter(r => !recentIds.includes(r.place_id));

  const openRestaurant = (r: RestaurantView) => {
    setRecentIds(previous => [r.place_id, ...previous.filter(id => id !== r.place_id)].slice(0, 8));
    router.push({ pathname: '/restaurant/[placeId]', params: restaurantRouteParams(r) });
  };

  const applyCustom = () => {
    const value = Number(customText);
    if (!Number.isFinite(value) || value <= 0 || value > MAX_DISTANCE) {
      Alert.alert('Invalid distance', 'Enter a distance greater than 0 and no greater than 50 miles.');
      return;
    }
    setDistance(value);
    setCustomVisible(false);
  };

  const renderRestaurant = (r: RestaurantView) => (
    <Pressable key={r.place_id} onPress={() => openRestaurant(r)} style={styles.result} accessibilityRole="button">
      <View style={styles.resultLeft}>
        <Text style={styles.resultName}>{r.name}</Text>
        <Text style={styles.resultSubtitle}>
          {[r.category ?? 'Restaurant', r.price, r.google_rating != null ? `★ ${r.google_rating.toFixed(1)}` : 'No rating']
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <Text style={styles.resultDistance}>{r.distance_miles.toFixed(1)} mi</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Back to map" style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.searchBox}>
          <Text style={styles.searchSymbol}>⌕</Text>
          <TextInput value={query} onChangeText={setQuery} placeholder="Search restaurants..."
            placeholderTextColor="#9aa3ad" style={styles.searchInput} autoCorrect={false} />
          {!!query && <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search">
            <Text style={styles.clear}>×</Text>
          </Pressable>}
        </View>
      </View>

      <View style={styles.filters}>
        <Pressable style={styles.filterButton} onPress={() => setMenu('distance')}>
          <Text style={styles.filterText}>{distance} miles</Text><Text style={styles.chevron}>▾</Text>
        </Pressable>
        <Pressable style={styles.filterButton} onPress={() => setMenu('status')}>
          <Text style={styles.filterText}>{STATUSES.find(s => s.value === status)?.label}</Text>
          <Text style={styles.chevron}>▾</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]} keyboardShouldPersistTaps="handled">
        {history.length > 0 && <>
          <Text style={styles.sectionLabel}>RECENT HISTORY</Text>
          {history.map(renderRestaurant)}
          <Text style={styles.historyEnd}>— End of Recent History —</Text>
        </>}
        <Text style={styles.sectionLabel}>SEARCH RESULTS</Text>
        {other.map(renderRestaurant)}
        {error ? (
          <Text style={styles.empty}>{error}</Text>
        ) : loading && matches.length === 0 ? (
          <Text style={styles.empty}>Loading restaurants…</Text>
        ) : (
          matches.length === 0 && <Text style={styles.empty}>No restaurants match these filters.</Text>
        )}
        {isMockApi() && (
          <Text style={styles.demoFootnote}>Demo restaurant results · Statuses are demo values</Text>
        )}
      </ScrollView>

      <Modal visible={menu !== null} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable style={styles.backdrop} onPress={() => setMenu(null)}>
          <View style={[styles.menu, { marginTop: insets.top + 110 }]}>
            <Text style={styles.menuTitle}>{menu === 'distance' ? 'Search radius' : 'Filter by status'}</Text>
            {(menu === 'distance' ? DISTANCES.map(n => ({ label: `${n} miles`, value: String(n) })) : STATUSES).map(item => {
              const selected = menu === 'distance' ? String(distance) === String(item.value) : status === item.value;
              return <Pressable key={String(item.value)} style={[styles.menuItem, selected && styles.menuSelected]} onPress={() => {
                if (menu === 'distance') setDistance(Number(item.value));
                else setStatus(item.value as StatusFilter);
                setMenu(null);
              }}>
                <Text style={[styles.menuText, selected && styles.activeText]}>{item.label}</Text>
                {selected && <Text style={styles.activeText}>✓</Text>}
              </Pressable>;
            })}
            {menu === 'distance' && <Pressable style={styles.menuItem} onPress={() => {
              setCustomText(String(distance)); setMenu(null); setCustomVisible(true);
            }}><Text style={styles.menuText}>Custom...</Text><Text style={styles.menuText}>›</Text></Pressable>}
          </View>
        </Pressable>
      </Modal>

      <Modal visible={customVisible} transparent animationType="fade" onRequestClose={() => setCustomVisible(false)}>
        <KeyboardAvoidingView style={styles.customBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCustomVisible(false)} />
          <View style={styles.customCard}>
            <Text style={styles.customTitle}>Custom Search Radius</Text>
            <Text style={styles.customDescription}>Enter a distance greater than 0 and up to 50 miles.</Text>
            <TextInput style={styles.customInput} value={customText} onChangeText={setCustomText} keyboardType="decimal-pad"
              placeholder="Miles" placeholderTextColor="#888" autoFocus selectTextOnFocus />
            <View style={styles.customActions}>
              <Pressable onPress={() => setCustomVisible(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable>
              <Pressable onPress={applyCustom} style={styles.applyButton}><Text style={styles.applyText}>Apply</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111111' },
  header: { paddingHorizontal: 12, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  backButton: { width: 28, alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#fff', fontSize: 36, lineHeight: 40 },
  searchBox: {
    flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8,
    borderColor: '#777', borderWidth: 1, backgroundColor: '#191919', borderRadius: 6
  },
  searchSymbol: { color: '#42baff', fontSize: 24 },
  searchInput: { color: '#fff', flex: 1, fontSize: 15, paddingVertical: 4 },
  clear: { color: '#ddd', fontSize: 24 },
  filters: { flexDirection: 'row', paddingHorizontal: 14, paddingBottom: 12, gap: 10 },
  filterButton: {
    flex: 1, minHeight: 39, borderColor: '#666', borderWidth: 1, backgroundColor: '#242424', borderRadius: 6,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, gap: 4
  },
  filterText: { color: '#fff', fontSize: 13, flexShrink: 1 },
  chevron: { color: '#fff', fontSize: 14 },
  scroll: { flex: 1 }, scrollContent: { paddingHorizontal: 15 },
  sectionLabel: { color: '#9ca3af', fontSize: 11, letterSpacing: 1.3, fontWeight: '700', marginTop: 17, marginBottom: 7 },
  result: {
    paddingHorizontal: 8, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', gap: 8,
    borderBottomColor: '#353535', borderBottomWidth: StyleSheet.hairlineWidth
  },
  resultLeft: { flex: 1, gap: 4 }, resultName: { color: '#fff', fontSize: 17, fontWeight: '600' },
  resultSubtitle: { color: '#a7a7a7', fontSize: 12 },
  resultDistance: { color: '#e6e6e6', fontSize: 13, fontWeight: '500' },
  historyEnd: { color: '#8f8f8f', textAlign: 'center', fontSize: 11, paddingTop: 16, paddingBottom: 10 },
  empty: { color: '#9a9a9a', fontSize: 14, textAlign: 'center', paddingTop: 30 },
  demoFootnote: { color: '#717171', fontSize: 11, textAlign: 'center', paddingTop: 30 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  menu: {
    marginHorizontal: 15, backgroundColor: '#202020', borderColor: '#555', borderWidth: 1, borderRadius: 8,
    padding: 8, maxHeight: '75%'
  },
  menuTitle: { color: '#aaa', padding: 10, fontSize: 12 },
  menuItem: {
    minHeight: 43, paddingHorizontal: 10, paddingVertical: 10, borderRadius: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  menuSelected: { backgroundColor: '#303b43' }, menuText: { color: '#fff', fontSize: 14 }, activeText: { color: '#42baff' },
  customBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 24 },
  customCard: { backgroundColor: '#202020', borderRadius: 10, borderColor: '#555', borderWidth: 1, padding: 20 },
  customTitle: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  customDescription: { color: '#aaa', fontSize: 13, marginBottom: 18 },
  customInput: {
    color: '#fff', fontSize: 16, borderColor: '#666', borderWidth: 1, borderRadius: 6,
    paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#151515'
  },
  customActions: { marginTop: 18, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelButton: { borderColor: '#666', borderWidth: 1, borderRadius: 5, paddingHorizontal: 15, paddingVertical: 10 },
  cancelText: { color: '#ddd' }, applyButton: { backgroundColor: '#287eae', borderRadius: 5, paddingHorizontal: 20, paddingVertical: 10 },
  applyText: { color: '#fff', fontWeight: '600' },
});
