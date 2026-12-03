import type { JournalEntry } from '@/api/types';
import { DEMO_RESTAURANTS } from '@/data/demo-restaurants';
import type { ApiRestaurant, Coordinates, RestaurantView } from '@/types/restaurant';

const EARTH_RADIUS_MILES = 3958.8;
export const milesToMeters = (miles: number) => Math.round(miles * 1609.344);

// The backend rejects radius_m above 50000 (about 31 miles), but the radius picker goes to 50.
export const MAX_RADIUS_M = 50000;
export const MAX_MAP_PINS = 40;
export const radiusMetersFor = (miles: number) => Math.min(milesToMeters(miles), MAX_RADIUS_M);

export function distanceMiles(a: Coordinates, b: Coordinates): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLng = radians(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) *
    Math.cos(radians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function destination(origin: Coordinates, miles: number, bearingDegrees: number): Coordinates {
  const d = miles / EARTH_RADIUS_MILES;
  const b = (bearingDegrees * Math.PI) / 180;
  const lat = (origin.latitude * Math.PI) / 180;
  const lng = (origin.longitude * Math.PI) / 180;
  const lat2 = Math.asin(Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(b));
  const lng2 = lng + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat), Math.cos(d) - Math.sin(lat) * Math.sin(lat2));
  return { latitude: (lat2 * 180) / Math.PI, longitude: ((((lng2 * 180) / Math.PI) + 540) % 360) - 180 };
}

// Demo adapter: shape is identical to the backend contract plus optional UI fields.
export function getDemoRestaurants(origin: Coordinates): RestaurantView[] {
  return sortRestaurantsByDistance(DEMO_RESTAURANTS.map(seed => {
    const position = destination(origin, seed.distance_seed_miles, seed.bearing_degrees);
    const { distance_seed_miles, bearing_degrees, ...restaurant } = seed;
    return { ...restaurant, ...position, distance_miles: distanceMiles(origin, position) };
  }));
}

// Production adapter: supply API data here once /restaurants/nearby is ready.
// Query: GET /restaurants/nearby?lat=<latitude>&lng=<longitude>&radius_m=<meters>
// Only use place_id returned by Google, not the synthetic demo_place_* identifiers.
export function normalizeApiRestaurants(results: ApiRestaurant[], origin: Coordinates): RestaurantView[] {
  return sortRestaurantsByDistance(results.map(restaurant => ({
    ...restaurant,
    distance_miles: distanceMiles(origin, { latitude: restaurant.latitude, longitude: restaurant.longitude }),
  })));
}

export function sortRestaurantsByDistance(restaurants: RestaurantView[]): RestaurantView[] {
  return [...restaurants].sort((a, b) => a.distance_miles - b.distance_miles);
}

// One line for a map pin. API results have no category or price, and may have no rating.
export function describeRestaurant(r: RestaurantView): string {
  const rating = r.google_rating != null ? `${r.google_rating} stars` : 'No rating';
  return [r.category, r.price, rating, `${r.distance_miles.toFixed(1)} miles away`]
    .filter(Boolean)
    .join(' • ');
}

// Route params for restaurant/[placeId]. Missing values become '' so the page shows its
// placeholders instead of the text "null".
export function restaurantRouteParams(r: RestaurantView) {
  return {
    placeId: r.place_id,
    name: r.name,
    rating: r.google_rating != null ? String(r.google_rating) : '',
    price: r.price ?? '',
    address: r.address,
    distance: r.distance_miles.toFixed(1),
    imageUrl: r.photo_url ?? '',
    journalStatus: r.journal_status ?? '',
    demoStatus: r.demo_status ?? '',
  };
}

// Fills in journal_status from the signed-in user's journal, because GET /restaurants/nearby
// doesn't yet (backend TODO). An entry wins; otherwise the restaurant keeps what it had (null
// from the API, or the demo value in mock mode). Returns the same array when nothing changes.
export function withJournalStatus(
  restaurants: RestaurantView[],
  entries: JournalEntry[],
): RestaurantView[] {
  if (entries.length === 0) return restaurants;
  const statusById = new Map(entries.map(e => [e.place_id, e.status]));
  return restaurants.map(r => {
    const status = statusById.get(r.place_id);
    return status && status !== r.journal_status ? { ...r, journal_status: status } : r;
  });
}
