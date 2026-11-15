// CONTRACT TYPES
// Shapes from CapstoneAPIContract.pdf. Field names must match the contract exactly.
// JournalEntry gets added here with the journal work.

export type User = {
  id: string;
  email: string;
  display_name: string;
};

// POST /auth/register and POST /auth/login both reply with this.
export type AuthResponse = {
  user: User;
  access_token: string;
};

// One restaurant from GET /restaurants/nearby. google_rating and photo_url can be null:
// the backend sends null when Google has no rating or photo (the contract shows strings).
export type Restaurant = {
  place_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  google_rating: number | null;
  photo_url: string | null;
  journal_status: 'want_to_try' | 'tried' | null;
};

// GET /restaurants/nearby replies with this.
export type NearbyResponse = {
  results: Restaurant[];
};

// Thrown by the API client for any failed request. `message` is the backend's
// { "error": "..." } text when there is one. `status` is 0 when no response came back
// (offline, wrong API_BASE_URL, or timeout).
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}
