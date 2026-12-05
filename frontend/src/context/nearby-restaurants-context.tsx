/**
 * Nearby Restaurants Context
 *
 * Shares nearby restaurant results between the Map and Search screens,
 * preventing duplicate requests to the Google Places-backed API.
 *
 * Responsibilities:
 * - Retrieve restaurants using the shared location and search radius.
 * - Wait until the user's location or fallback coordinates are available.
 * - Combine restaurant results with account-specific journal statuses.
 * - Expose restaurant data, loading state, and errors through useNearby().
 *
 * Requires SearchRadiusProvider for location data and AuthProvider
 * for journal authentication. Both are configured in app/_layout.tsx.
 *
 * Journal statuses are currently populated using GET /journal because
 * the nearby restaurant endpoint does not yet provide them directly.
 */

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useSearchRadius } from '@/context/SearchRadiusContext';
import { useJournal } from '@/hooks/use-journal';
import { useNearbyRestaurants, type NearbyState } from '@/hooks/use-nearby-restaurants';
import { withJournalStatus } from '@/services/restaurant-source';

const NearbyContext = createContext<NearbyState | null>(null);

export function NearbyRestaurantsProvider({ children }: { children: ReactNode }) {
  const { origin, locationKnown, distance } = useSearchRadius();
  // Wait for the map to learn the location before the first (paid) search.
  const nearby = useNearbyRestaurants(locationKnown ? origin : null, distance);
  // Signed out, entries is empty and every restaurant keeps its own status.
  const { entries } = useJournal();
  const restaurants = useMemo(
    () => withJournalStatus(nearby.restaurants, entries),
    [nearby.restaurants, entries],
  );
  const value = useMemo(
    () => ({ restaurants, loading: nearby.loading, error: nearby.error }),
    [restaurants, nearby.loading, nearby.error],
  );
  return <NearbyContext.Provider value={value}>{children}</NearbyContext.Provider>;
}

export function useNearby(): NearbyState {
  const value = useContext(NearbyContext);
  if (!value) throw new Error('useNearby requires NearbyRestaurantsProvider in app/_layout.tsx');
  return value;
}
