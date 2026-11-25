// RESTAURANT API
// API functions for:
// GET /restaurants/nearby
//
// See the API contract for the request and response shapes.
//
// This file should contain API functions only.
// Do not put UI code here.
import { apiRequest } from '@/api/client';
import type { JournalStatus, NearbyResponse } from '@/api/types';


export type NewRestaurantCard = {
  name: string;
  rating: number;
  address: string;
  photo: string;
  status: JournalStatus;
  

}

// Sends the token when there is one. The backend doesn't require it yet, but it will
// need it to fill in journal_status for the signed-in user.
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
