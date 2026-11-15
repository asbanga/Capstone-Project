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
