// CONTRACT TYPES
// Shapes from CapstoneAPIContract.pdf. Field names must match the contract exactly.
// Restaurant and JournalEntry get added here with the map and journal work.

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
