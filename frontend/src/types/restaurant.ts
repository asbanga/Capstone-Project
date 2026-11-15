import type { Restaurant } from '@/api/types';

// The contract's Restaurant (GET /restaurants/nearby), defined once in src/api/types.ts.
export type ApiRestaurant = Restaurant;
export type JournalStatus = Restaurant['journal_status'];

// These are presentation-only extensions; not fields promised by the API.
export type RestaurantView = ApiRestaurant & {
  distance_miles: number;
  category?: string;
  price?: string;
  // The API currently supports only null, want_to_try and tried.
  demo_status?: 'excluded';
};

export type DemoRestaurantSeed = ApiRestaurant & {
  distance_seed_miles: number;
  bearing_degrees: number;
  category: string;
  price: string;
  demo_status?: 'excluded';
};

export type Coordinates = { latitude: number; longitude: number };
