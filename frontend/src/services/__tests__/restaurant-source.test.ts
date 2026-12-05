import {
  describeRestaurant,
  MAX_RADIUS_M,
  radiusMetersFor,
  restaurantRouteParams,
  withJournalStatus,
} from '@/services/restaurant-source';
import type { JournalEntry } from '@/api/types';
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

describe('withJournalStatus', () => {
  const entry = (place_id: string, status: JournalEntry['status']): JournalEntry => ({
    id: `entry_${place_id}`,
    place_id,
    name: 'Somewhere',
    status,
    notes: '',
  });
  const other: RestaurantView = { ...fromApi, place_id: 'ChIJ456', name: 'Other Place' };

  test('with no journal entries, returns the same list untouched', () => {
    const list = [fromApi, other];
    expect(withJournalStatus(list, [])).toBe(list);
  });

  test("an entry fills in that restaurant's status", () => {
    const [mine, notMine] = withJournalStatus([fromApi, other], [entry('ChIJ123', 'tried')]);
    expect(mine.journal_status).toBe('tried');
    expect(notMine.journal_status).toBeNull();
    expect(notMine).toBe(other);
  });

  test('an entry overrides a demo status', () => {
    const demo: RestaurantView = { ...fromApi, journal_status: 'want_to_try' };
    const [result] = withJournalStatus([demo], [entry('ChIJ123', 'tried')]);
    expect(result.journal_status).toBe('tried');
  });

  test('a restaurant with no matching entry keeps its demo status', () => {
    const demo: RestaurantView = { ...fromApi, journal_status: 'want_to_try' };
    const [result] = withJournalStatus([demo], [entry('somewhere_else', 'tried')]);
    expect(result.journal_status).toBe('want_to_try');
  });

  test('does not change the input', () => {
    withJournalStatus([fromApi], [entry('ChIJ123', 'tried')]);
    expect(fromApi.journal_status).toBeNull();
  });
});
