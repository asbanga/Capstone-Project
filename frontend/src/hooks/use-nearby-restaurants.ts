// NEARBY RESTAURANTS HOOK
// The restaurants around `origin`, for the map and search screens.
// USE_MOCK_API=true (the default in app.config.ts): Nick's demo data, no network.
// USE_MOCK_API=false: GET /restaurants/nearby through src/api/restaurants.ts.
import Constants from 'expo-constants';
import { useEffect, useMemo, useState } from 'react';

import { fetchNearbyRestaurants } from '@/api/restaurants';
import { ApiError } from '@/api/types';
import {
  getDemoRestaurants,
  normalizeApiRestaurants,
  radiusMetersFor,
} from '@/services/restaurant-source';
import type { Coordinates, RestaurantView } from '@/types/restaurant';

type NearbyState = {
  restaurants: RestaurantView[];
  loading: boolean;
  error: string | null;
};

// The last finished request, and which origin + radius it was for.
type Finished = { key: string; restaurants: RestaurantView[]; error: string | null };

export function useNearbyRestaurants(origin: Coordinates, radiusMiles: number): NearbyState {
  const useMock = Constants.expoConfig?.extra?.useMockApi !== false;
  const radiusM = radiusMetersFor(radiusMiles);
  const key = `${origin.latitude},${origin.longitude},${radiusM}`;

  const demo = useMemo(() => (useMock ? getDemoRestaurants(origin) : []), [useMock, origin]);
  const [finished, setFinished] = useState<Finished | null>(null);

  useEffect(() => {
    if (useMock) return;
    // A newer origin or radius makes this request stale; its reply is then ignored.
    let cancelled = false;
    fetchNearbyRestaurants(origin.latitude, origin.longitude, radiusM)
      .then(({ results }) => {
        if (!cancelled) {
          setFinished({ key, restaurants: normalizeApiRestaurants(results, origin), error: null });
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          const error = e instanceof ApiError ? e.message : 'Could not load restaurants.';
          setFinished({ key, restaurants: [], error });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [useMock, origin, radiusM, key]);

  if (useMock) return { restaurants: demo, loading: false, error: null };
  const current = finished?.key === key;
  return {
    // While a new request loads, keep showing the previous pins rather than an empty map.
    restaurants: finished?.restaurants ?? [],
    loading: !current,
    error: current ? finished.error : null,
  };
}
