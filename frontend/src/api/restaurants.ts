/**
 * Restaurant API
 *
 * Provides API functions for retrieving nearby restaurants from the backend.
 * Restaurant information is obtained through the Google Places integration
 * managed by the backend.
 *
 * Endpoints:
 * - GET /restaurants/nearby — Retrieves restaurants within a specified
 *   radius of the provided geographic coordinates.
 *
 * The endpoint accepts latitude, longitude, and a search radius in meters.
 * These parameters are serialized into the request URL using URLSearchParams.
 *
 * Authentication tokens are included when available. Although the endpoint
 * does not currently require authentication, the backend may use the token
 * to populate account-specific journal_status values in future responses.
 *
 * Request and response types follow the API contract. This module handles
 * restaurant API requests; data normalization, filtering, and presentation
 * are handled elsewhere in the application.
 */


import { apiRequest } from '@/api/client';
import type { NearbyResponse } from '@/api/types';

// Include an available authentication token so the backend can eventually
// return journal_status values associated with the signed-in user.
export function fetchNearbyRestaurants(
  lat: number,
  lng: number,
  radiusM: number,
): Promise<NearbyResponse> {
  const query = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius_m: String(radiusM),
  });
  return apiRequest<NearbyResponse>(`/restaurants/nearby?${query}`);
}
