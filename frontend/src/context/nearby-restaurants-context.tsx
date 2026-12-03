// NEARBY RESTAURANTS (shared)
// One GET /restaurants/nearby result for the whole app. Map and Search both read it with
// useNearby(), so opening Search doesn't repeat the map's request (each one costs a
// Google call). Must sit inside SearchRadiusProvider, which supplies the origin and radius.
import { createContext, useContext, type ReactNode } from 'react';

import { useSearchRadius } from '@/context/SearchRadiusContext';
import { useNearbyRestaurants, type NearbyState } from '@/hooks/use-nearby-restaurants';

const NearbyContext = createContext<NearbyState | null>(null);

export function NearbyRestaurantsProvider({ children }: { children: ReactNode }) {
  const { origin, locationKnown, distance } = useSearchRadius();
  // Wait for the map to learn the location before the first (paid) search.
  const value = useNearbyRestaurants(locationKnown ? origin : null, distance);
  return <NearbyContext.Provider value={value}>{children}</NearbyContext.Provider>;
}

export function useNearby(): NearbyState {
  const value = useContext(NearbyContext);
  if (!value) throw new Error('useNearby requires NearbyRestaurantsProvider in app/_layout.tsx');
  return value;
}
