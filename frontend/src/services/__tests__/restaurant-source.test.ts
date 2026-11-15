import {
  describeRestaurant,
  MAX_RADIUS_M,
  radiusMetersFor,
  restaurantRouteParams,
} from '@/services/restaurant-source';
import type { RestaurantView } from '@/types/restaurant';

// What GET /restaurants/nearby can send: no rating, no photo, and no demo-only fields.
const fromApi: RestaurantView = {
  place_id: 'ChIJ123',
  name: 'Trattoria Roma',
  address: '123 Main St',
  latitude: 33.52,
  longitude: -86.8,
  google_rating: null,
  photo_url: null,
  journal_status: null,
  distance_miles: 1.234,
};

test('converts miles to whole meters', () => {
  expect(radiusMetersFor(1)).toBe(1609);
  expect(radiusMetersFor(25)).toBe(40234);
});

test('caps the radius at the backend limit of 50000 m', () => {
  expect(MAX_RADIUS_M).toBe(50000);
  expect(radiusMetersFor(50)).toBe(50000);
});

test('describes an API restaurant without "null" or "undefined"', () => {
  expect(describeRestaurant(fromApi)).toBe('No rating • 1.2 miles away');
});

test('describes a demo restaurant with its category, price and rating', () => {
  const demo = { ...fromApi, category: 'Italian', price: '$$', google_rating: 4.5 };
  expect(describeRestaurant(demo)).toBe('Italian • $$ • 4.5 stars • 1.2 miles away');
});

test('route params turn a missing rating and photo into empty strings', () => {
  expect(restaurantRouteParams(fromApi)).toEqual({
    placeId: 'ChIJ123',
    name: 'Trattoria Roma',
    rating: '',
    price: '',
    address: '123 Main St',
    distance: '1.2',
    imageUrl: '',
    journalStatus: '',
    demoStatus: '',
  });
});
