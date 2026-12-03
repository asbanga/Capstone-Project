/**
 * Search Radius Context
 *
 * Shares the restaurant search radius and geographic origin between
 * the Map and Search screens.
 *
 * Responsibilities:
 * - Maintain a synchronized search radius, defaulting to 15 miles.
 * - Validate radius changes against the 50-mile maximum.
 * - Store GPS coordinates or the demonstration fallback location.
 * - Prevent restaurant searches until a search origin is established.
 *
 * The nearby restaurants context uses these values to determine
 * when and where restaurant searches should occur.
 */

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Coordinates } from '@/types/restaurant';

export const DISTANCES = [2.5, 5, 10, 15, 25] as const;
export const MAX_DISTANCE = 50;
// Demo fallback matches the original Map screen if GPS permission is denied. (UH Coordinates)
export const FALLBACK_LOCATION: Coordinates = { latitude: 33.498621, longitude: -86.805014 };

type SearchContextValue = {
  distance: number;
  setDistance: (miles: number) => void;
  origin: Coordinates;
  // False until the map has either a GPS fix or knows it can't get one. Restaurants aren't
  // fetched before then, so the app never pays for a search around the placeholder location.
  locationKnown: boolean;
  setOrigin: (point: Coordinates) => void;
  // No GPS (permission denied or an error): search around FALLBACK_LOCATION instead.
  fallBackToDefaultLocation: () => void;
};
const SearchContext = createContext<SearchContextValue | null>(null);
export function SearchRadiusProvider({ children }: { children: ReactNode }) {
  // Preserve existing Map default: 15 miles. Both screens update this value.
  const [distance, setDistanceState] = useState(15);
  const [origin, setOriginState] = useState<Coordinates>(FALLBACK_LOCATION);
  const [locationKnown, setLocationKnown] = useState(false);
  const setDistance = useCallback((miles: number) => {
    if (Number.isFinite(miles) && miles > 0 && miles <= MAX_DISTANCE) setDistanceState(miles);
  }, []);
  const setOrigin = useCallback((point: Coordinates) => {
    setOriginState(point);
    setLocationKnown(true);
  }, []);
  // Reset to demo coordinates when GPS is unavailable.
  const fallBackToDefaultLocation = useCallback(() => {
    setOriginState(FALLBACK_LOCATION);
    setLocationKnown(true);
  }, []);
  const value = useMemo(
    () => ({ distance, setDistance, origin, locationKnown, setOrigin, fallBackToDefaultLocation }),
    [distance, setDistance, origin, locationKnown, setOrigin, fallBackToDefaultLocation],
  );
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}
export function useSearchRadius() {
  const value = useContext(SearchContext);
  if (!value) throw new Error('useSearchRadius requires SearchRadiusProvider in app/_layout.tsx');
  return value;
}
