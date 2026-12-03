// NEARBY RESTAURANTS (shared)
// One GET /restaurants/nearby result for the whole app. Map and Search both read it with
// useNearby(), so opening Search doesn't repeat the map's request (each one costs a
// Google call). Must sit inside SearchRadiusProvider, which supplies the origin and radius,
// and AuthProvider, which useJournal needs.
//
// Each restaurant's journal_status comes from the signed-in user's journal (GET /journal),
// because the nearby endpoint doesn't fill it in yet. useJournal reloads whenever an entry
// is saved or removed, so pin colors and the Search status filter stay current.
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
