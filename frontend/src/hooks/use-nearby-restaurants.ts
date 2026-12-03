// NEARBY RESTAURANTS HOOK
// The restaurants around `origin`. Screens don't call this directly: they read the one shared
// result from useNearby() (src/context/nearby-restaurants-context.tsx), so Map and Search
// share a single request.
// USE_MOCK_API=true (the default in app.config.ts): Nick's demo data, no network.
// USE_MOCK_API=false: GET /restaurants/nearby through src/api/restaurants.ts.
//
// Every request costs a Google call, so this fetches only when it must:
// - origin null means the location isn't known yet: wait instead of fetching a placeholder spot.
// - The request uses coordinates rounded to about 100 m, so GPS drift or a recenter tap
//   without moving doesn't refetch. Distances still use the exact origin.
import Constants from 'expo-constants';
import { useEffect, useMemo, useState } from 'react';

import { fetchNearbyRestaurants } from '@/api/restaurants';
import { ApiError } from '@/api/types';
import {
  getDemoRestaurants,
  normalizeApiRestaurants,
  radiusMetersFor,
} from '@/services/restaurant-source';
import type { ApiRestaurant, Coordinates, RestaurantView } from '@/types/restaurant';

export type NearbyState = {
  restaurants: RestaurantView[];
  loading: boolean;
  error: string | null;
};

// USE_MOCK_API is on unless .env sets it to false (see app.config.ts).
export const isMockApi = () => Constants.expoConfig?.extra?.useMockApi !== false;

// 3 decimal places of latitude/longitude is about 110 m.
export const roundCoordinate = (value: number) => Math.round(value * 1000) / 1000;

// The last finished request, and which rounded origin + radius it was for.
type Finished = { key: string; results: ApiRestaurant[]; error: string | null };

const NO_RESULTS: ApiRestaurant[] = [];

export function useNearbyRestaurants(origin: Coordinates | null, radiusMiles: number): NearbyState {
  const useMock = isMockApi();
  const radiusM = radiusMetersFor(radiusMiles);
  const lat = origin ? roundCoordinate(origin.latitude) : null;
  const lng = origin ? roundCoordinate(origin.longitude) : null;
  const key = `${lat},${lng},${radiusM}`;

  const demo = useMemo(
    () => (useMock && origin ? getDemoRestaurants(origin) : []),
    [useMock, origin],
  );
  const [finished, setFinished] = useState<Finished | null>(null);

  useEffect(() => {
    if (useMock || lat === null || lng === null) return;
    // A newer origin or radius makes this request stale; its reply is then ignored.
    let cancelled = false;
    fetchNearbyRestaurants(lat, lng, radiusM)
      .then(({ results }) => {
        if (!cancelled) setFinished({ key, results, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          const error = e instanceof ApiError ? e.message : 'Could not load restaurants.';
          setFinished({ key, results: [], error });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [useMock, lat, lng, radiusM, key]);

  // While a new request loads, keep showing the previous pins rather than an empty map.
  const results = finished?.results ?? NO_RESULTS;
  const restaurants = useMemo(
    () => (origin ? normalizeApiRestaurants(results, origin) : []),
    [results, origin],
  );

  if (origin === null) return { restaurants: [], loading: true, error: null };
  if (useMock) return { restaurants: demo, loading: false, error: null };
  const current = finished?.key === key;
  return { restaurants, loading: !current, error: current ? finished.error : null };
}
