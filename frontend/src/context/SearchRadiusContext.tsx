import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Coordinates } from '@/types/restaurant';

export const DISTANCES = [2.5, 5, 10, 15, 25] as const;
export const MAX_DISTANCE = 50;
// Demo fallback matches the original Map screen if GPS permission is denied.
export const FALLBACK_LOCATION: Coordinates = { latitude: 33.498621, longitude: -86.805014 };

type SearchContextValue = {
  distance: number;
  setDistance: (miles: number) => void;
  origin: Coordinates;
  setOrigin: (point: Coordinates) => void;
};
const SearchContext = createContext<SearchContextValue | null>(null);
export function SearchRadiusProvider({ children }: { children: ReactNode }) {
  // Preserve existing Map default: 15 miles. Both screens update this value.
  const [distance, setDistanceState] = useState(15);
  const [origin, setOrigin] = useState<Coordinates>(FALLBACK_LOCATION);
  const setDistance = (miles: number) => {
    if (Number.isFinite(miles) && miles > 0 && miles <= MAX_DISTANCE) setDistanceState(miles);
  };
  const value = useMemo(() => ({ distance, setDistance, origin, setOrigin }), [distance, origin]);
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}
export function useSearchRadius() {
  const value = useContext(SearchContext);
  if (!value) throw new Error('useSearchRadius requires SearchRadiusProvider in app/_layout.tsx');
  return value;
}
