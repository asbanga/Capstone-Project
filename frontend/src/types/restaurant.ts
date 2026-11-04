// Mirrors GET /restaurants/nearby in CapstoneAPIContract.pdf.
export type JournalStatus = 'want_to_try' | 'tried' | null;
export type ApiRestaurant = {
  place_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  google_rating: number;
  photo_url: string;
  journal_status: JournalStatus;
};

// These are presentation-only extensions; not fields promised by the API.
export type RestaurantView = ApiRestaurant & {
  distance_miles: number;
  category?: string;
  price?: string;
  // The API currently supports only null, want_to_try and tried.
  demo_status?: 'excluded';
};

export type DemoRestaurantSeed = ApiRestaurant & {
  distance_seed_miles: number;
  bearing_degrees: number;
  category: string;
  price: string;
  demo_status?: 'excluded';
};

export type Coordinates = { latitude: number; longitude: number };
