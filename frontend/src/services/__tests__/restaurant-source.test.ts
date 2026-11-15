import { MAX_RADIUS_M, radiusMetersFor } from '@/services/restaurant-source';

test('converts miles to whole meters', () => {
  expect(radiusMetersFor(1)).toBe(1609);
  expect(radiusMetersFor(25)).toBe(40234);
});

test('caps the radius at the backend limit of 50000 m', () => {
  expect(MAX_RADIUS_M).toBe(50000);
  expect(radiusMetersFor(50)).toBe(50000);
});
