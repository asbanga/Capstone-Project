import { apiRequest } from '@/api/client';
import { fetchNearbyRestaurants } from '@/api/restaurants';
import { ApiError, type NearbyResponse } from '@/api/types';

jest.mock('@/api/client', () => ({ apiRequest: jest.fn() }));

const mockApiRequest = apiRequest as jest.MockedFunction<typeof apiRequest>;

const nearbyResponse: NearbyResponse = {
  results: [
    {
      place_id: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
      name: 'Trattoria Roma',
      address: '123 Main St, Birmingham, AL',
      latitude: 33.5207,
      longitude: -86.8025,
      google_rating: 4.5,
      photo_url: null,
      journal_status: null,
    },
  ],
};

beforeEach(() => {
  mockApiRequest.mockReset().mockResolvedValue(nearbyResponse);
});

test('requests /restaurants/nearby with lat, lng and radius_m', async () => {
  await fetchNearbyRestaurants(33.52, -86.8, 1500);

  expect(mockApiRequest).toHaveBeenCalledWith(
    '/restaurants/nearby?lat=33.52&lng=-86.8&radius_m=1500',
  );
});

test('returns the results array', async () => {
  await expect(fetchNearbyRestaurants(33.52, -86.8, 1500)).resolves.toEqual(nearbyResponse);
});

test('passes the backend error through', async () => {
  mockApiRequest.mockRejectedValue(new ApiError(502, 'Could not load restaurants right now'));

  await expect(fetchNearbyRestaurants(33.52, -86.8, 1500)).rejects.toMatchObject({
    status: 502,
    message: 'Could not load restaurants right now',
  });
});
