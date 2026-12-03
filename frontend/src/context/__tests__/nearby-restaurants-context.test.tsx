import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { fetchNearbyRestaurants } from '@/api/restaurants';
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

const mockFetch = jest.mocked(fetchNearbyRestaurants);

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
