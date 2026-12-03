import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { fetchNearbyRestaurants } from '@/api/restaurants';
import type { JournalEntry, Restaurant } from '@/api/types';
import { NearbyRestaurantsProvider, useNearby } from '@/context/nearby-restaurants-context';
import {
  FALLBACK_LOCATION,
  SearchRadiusProvider,
  useSearchRadius,
} from '@/context/SearchRadiusContext';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { useMockApi: false } } },
}));
jest.mock('@/api/restaurants', () => ({ fetchNearbyRestaurants: jest.fn() }));
// The signed-in user's journal, set per test. (The real hook needs AuthProvider.)
let mockEntries: JournalEntry[] = [];
jest.mock('@/hooks/use-journal', () => ({
  useJournal: () => ({
    entries: mockEntries,
    loading: false,
    error: null,
    signedIn: true,
    reload: jest.fn(),
  }),
}));

const mockFetch = jest.mocked(fetchNearbyRestaurants);

const place = (id: string): Restaurant => ({
  place_id: id,
  name: id,
  address: '1 Main St',
  latitude: 33.4,
  longitude: -86.81,
  google_rating: null,
  photo_url: null,
  journal_status: null,
});
const entry = (place_id: string, status: JournalEntry['status']): JournalEntry => ({
  id: `entry_${place_id}`,
  place_id,
  name: place_id,
  status,
  notes: '',
});

function Providers({ children }: { children: ReactNode }) {
  return (
    <SearchRadiusProvider>
      <NearbyRestaurantsProvider>{children}</NearbyRestaurantsProvider>
    </SearchRadiusProvider>
  );
}

// Stands in for the Map and Search screens reading the shared result at the same time.
function useTwoScreens() {
  return { map: useNearby(), search: useNearby(), location: useSearchRadius() };
}

beforeEach(() => {
  mockFetch.mockReset();
  mockFetch.mockResolvedValue({ results: [] });
  mockEntries = [];
});

test('does not search the placeholder location before the real one is known', async () => {
  const { result } = await renderHook(useTwoScreens, { wrapper: Providers });

  expect(result.current.location.locationKnown).toBe(false);
  expect(mockFetch).not.toHaveBeenCalled();
  expect(result.current.map.loading).toBe(true);
});

test('Map and Search share one request once the location is known', async () => {
  const { result } = await renderHook(useTwoScreens, { wrapper: Providers });

  await act(async () => result.current.location.setOrigin({ latitude: 33.4, longitude: -86.81 }));

  await waitFor(() => expect(result.current.map.loading).toBe(false));
  expect(result.current.search.loading).toBe(false);
  expect(mockFetch).toHaveBeenCalledTimes(1);
  expect(mockFetch).toHaveBeenCalledWith(33.4, -86.81, 24140);
});

test('without GPS, searches the fallback location', async () => {
  const { result } = await renderHook(useTwoScreens, { wrapper: Providers });

  await act(async () => result.current.location.fallBackToDefaultLocation());

  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
  expect(mockFetch).toHaveBeenCalledWith(
    Math.round(FALLBACK_LOCATION.latitude * 1000) / 1000,
    Math.round(FALLBACK_LOCATION.longitude * 1000) / 1000,
    24140,
  );
  expect(result.current.location.locationKnown).toBe(true);
});

test('useNearby outside the provider explains what is missing', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(renderHook(() => useNearby())).rejects.toThrow('NearbyRestaurantsProvider');
});

test("fills in each restaurant's status from the user's journal, on both screens", async () => {
  mockFetch.mockResolvedValue({ results: [place('visited'), place('interested'), place('new')] });
  mockEntries = [entry('visited', 'tried'), entry('interested', 'want_to_try')];
  const { result } = await renderHook(useTwoScreens, { wrapper: Providers });

  await act(async () => result.current.location.setOrigin({ latitude: 33.4, longitude: -86.81 }));
  await waitFor(() => expect(result.current.map.loading).toBe(false));

  const statuses = (list: typeof result.current.map.restaurants) =>
    Object.fromEntries(list.map((r) => [r.place_id, r.journal_status]));
  const expected = { visited: 'tried', interested: 'want_to_try', new: null };
  expect(statuses(result.current.map.restaurants)).toEqual(expected);
  expect(statuses(result.current.search.restaurants)).toEqual(expected);
});

test('a journal change updates statuses without another nearby search', async () => {
  mockFetch.mockResolvedValue({ results: [place('spot')] });
  const { result, rerender } = await renderHook(useTwoScreens, { wrapper: Providers });
  await act(async () => result.current.location.setOrigin({ latitude: 33.4, longitude: -86.81 }));
  await waitFor(() => expect(result.current.map.loading).toBe(false));
  expect(result.current.map.restaurants[0].journal_status).toBeNull();

  mockEntries = [entry('spot', 'tried')]; // the user saved it as Visited
  await rerender({});

  expect(result.current.map.restaurants[0].journal_status).toBe('tried');
  expect(mockFetch).toHaveBeenCalledTimes(1);
});
