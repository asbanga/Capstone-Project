/**
 * API Contract Types
 *
 * Defines the shared TypeScript types used by the frontend to communicate
 * with the backend. These definitions follow CapstoneAPIContract.pdf and
 * must remain consistent with the backend's request and response formats.
 *
 * Responsibilities:
 * - Define user and authentication response structures.
 * - Represent restaurant information returned by nearby searches.
 * - Define journal entries and their supported status values.
 * - Describe API response structures used by the networking layer.
 * - Provide a standardized error type for failed API requests.
 *
 * Property names match the backend's JSON fields and should not be renamed
 * without updating the API contract and corresponding backend implementation.
 *
 * Some definitions account for differences between the documented contract
 * and actual backend responses, such as nullable restaurant information and
 * additional journal entry fields.
 */

export type User = {
  id: string;
  email: string;
  display_name: string;
};

// Both registration and login return user information and an access token.
export type AuthResponse = {
  user: User;
  access_token: string;
};

// Represents a restaurant returned by GET /restaurants/nearby.
// Google may not provide a rating or photo, so these fields accept null.
export type Restaurant = {
  place_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  google_rating: number | null;
  photo_url: string | null;
  journal_status: JournalStatus | null;
};

export type NearbyResponse = {
  results: Restaurant[];
};

export type JournalStatus = 'want_to_try' | 'tried';

// Represents a saved journal entry associated with a specific restaurant.
// The name is stored as a snapshot of the restaurant's name and is being
// added to the API contract. The backend also returns created_at, which
// the frontend does not currently use.
export type JournalEntry = {
  id: string;
  place_id: string;
  name: string;
  status: JournalStatus;
  notes: string;
};

export type JournalListResponse = {
  entries: JournalEntry[];
};

// Standardizes API failures for handling throughout the frontend.
// The message contains the backend's error text when available.
// Status 0 indicates a network failure, timeout, or unreachable server.
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}
