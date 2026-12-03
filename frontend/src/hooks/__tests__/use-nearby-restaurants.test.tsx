import { renderHook, waitFor } from '@testing-library/react-native';
import Constants from 'expo-constants';

import { fetchNearbyRestaurants } from '@/api/restaurants';
import { ApiError, type NearbyResponse, type Restaurant } from '@/api/types';
import { useNearbyRestaurants } from '@/hooks/use-nearby-restaurants';
import { getDemoRestaurants } from '@/services/restaurant-source';
import type { Coordinates } from '@/types/restaurant';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { useMockApi: false } } },
}));
jest.mock('@/api/restaurants', () => ({ fetchNearbyRestaurants: jest.fn() }));

const mockFetch = jest.mocked(fetchNearbyRestaurants);
const extra = Constants.expoConfig!.extra as { useMockApi: boolean };

const birmingham: Coordinates = { latitude: 33.52, longitude: -86.8 };
const hoover: Coordinates = { latitude: 33.4, longitude: -86.81 };

function restaurant(name: string, at: Coordinates): Restaurant {
  return {
    place_id: `id_${name}`,
    name,
    address: '1 Main St',
    latitude: at.latitude,
    longitude: at.longitude,
    google_rating: null,
    photo_url: null,
    journal_status: null,
  };
}

// A fetch that resolves only when the test says so.
function deferred() {
  let resolve!: (value: NearbyResponse) => void;
  const promise = new Promise<NearbyResponse>((r) => (resolve = r));
  return { promise, resolve };
}

beforeEach(() => {
  mockFetch.mockReset();
  extra.useMockApi = false;
});

test('mock mode returns demo restaurants without fetching', async () => {
  extra.useMockApi = true;

  const { result } = await renderHook(() => useNearbyRestaurants(birmingham, 15));

  expect(mockFetch).not.toHaveBeenCalled();
  expect(result.current.loading).toBe(false);
  expect(result.current.restaurants).toEqual(getDemoRestaurants(birmingham));
});

test('api mode fetches with the capped radius and adds distances', async () => {
  mockFetch.mockResolvedValue({ results: [restaurant('Trattoria', birmingham)] });

  const { result } = await renderHook(() => useNearbyRestaurants(birmingham, 50));

  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(mockFetch).toHaveBeenCalledWith(33.52, -86.8, 50000);
  expect(result.current.error).toBeNull();
  expect(result.current.restaurants).toHaveLength(1);
  expect(result.current.restaurants[0].name).toBe('Trattoria');
  expect(result.current.restaurants[0].distance_miles).toBeCloseTo(0);
});

test('api mode exposes the error message and no restaurants', async () => {
  mockFetch.mockRejectedValue(new ApiError(0, "Can't reach the server."));

  const { result } = await renderHook(() => useNearbyRestaurants(birmingham, 15));

  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toBe("Can't reach the server.");
  expect(result.current.restaurants).toEqual([]);
});

test('ignores a stale response when the origin changes before it resolves', async () => {
  const first = deferred();
  const second = deferred();
  mockFetch.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

  const { result, rerender } = await renderHook(
    ({ origin }: { origin: Coordinates }) => useNearbyRestaurants(origin, 15),
    { initialProps: { origin: birmingham } },
  );
  await rerender({ origin: hoover });

  second.resolve({ results: [restaurant('New', hoover)] });
  await waitFor(() => expect(result.current.loading).toBe(false));
  first.resolve({ results: [restaurant('Old', birmingham)] });
  await first.promise;

  expect(result.current.restaurants.map((r) => r.name)).toEqual(['New']);
});

// Each request costs a Google call, so the hook avoids the ones that can't change the result.

test('waits without fetching while the location is unknown', async () => {
  const { result } = await renderHook(() => useNearbyRestaurants(null, 15));

  expect(mockFetch).not.toHaveBeenCalled();
  expect(result.current).toEqual({ restaurants: [], loading: true, error: null });
});

test('mock mode also waits for the location', async () => {
  extra.useMockApi = true;

  const { result } = await renderHook(() => useNearbyRestaurants(null, 15));

  expect(result.current.restaurants).toEqual([]);
  expect(result.current.loading).toBe(true);
});

test('fetches once the location becomes known', async () => {
  mockFetch.mockResolvedValue({ results: [restaurant('Trattoria', birmingham)] });

  const { result, rerender } = await renderHook(
    ({ origin }: { origin: Coordinates | null }) => useNearbyRestaurants(origin, 15),
    { initialProps: { origin: null as Coordinates | null } },
  );
  await rerender({ origin: birmingham });

  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(mockFetch).toHaveBeenCalledTimes(1);
  expect(result.current.restaurants.map((r) => r.name)).toEqual(['Trattoria']);
});

test('sends coordinates rounded to about 100 m', async () => {
  mockFetch.mockResolvedValue({ results: [] });

  await renderHook(() => useNearbyRestaurants({ latitude: 33.520649, longitude: -86.802512 }, 15));

  await waitFor(() => expect(mockFetch).toHaveBeenCalled());
  expect(mockFetch).toHaveBeenCalledWith(33.521, -86.803, 24140);
});

test('a few meters of GPS drift or a new object for the same spot does not refetch', async () => {
  mockFetch.mockResolvedValue({ results: [restaurant('Trattoria', birmingham)] });

  const { result, rerender } = await renderHook(
    ({ origin }: { origin: Coordinates }) => useNearbyRestaurants(origin, 15),
    { initialProps: { origin: birmingham } },
  );
  await waitFor(() => expect(result.current.loading).toBe(false));

  await rerender({ origin: { ...birmingham } }); // recenter without moving
  await rerender({ origin: { latitude: 33.52004, longitude: -86.80003 } }); // ~5 m of drift

  expect(mockFetch).toHaveBeenCalledTimes(1);
  expect(result.current.loading).toBe(false);
  expect(result.current.restaurants).toHaveLength(1);
});

test('distances use the exact origin, not the rounded one', async () => {
  const at = { latitude: 33.5204, longitude: -86.8004 };
  mockFetch.mockResolvedValue({ results: [restaurant('Here', at)] });

  const { result } = await renderHook(() => useNearbyRestaurants(at, 15));

  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.restaurants[0].distance_miles).toBe(0);
});

test('a real move (over ~100 m) fetches again', async () => {
  mockFetch.mockResolvedValue({ results: [] });

  const { result, rerender } = await renderHook(
    ({ origin }: { origin: Coordinates }) => useNearbyRestaurants(origin, 15),
    { initialProps: { origin: birmingham } },
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  await rerender({ origin: { latitude: 33.523, longitude: -86.8 } }); // ~330 m north

  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
});
