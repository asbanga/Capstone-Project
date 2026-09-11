"""

SETUP
1. https://console.cloud.google.com/google/maps-apis

2.  export GOOGLE_MAPS_API_KEY="your_key_here"      (macOS/Linux)
    setx GOOGLE_MAPS_API_KEY "your_key_here"         (Windows)

   or pass it with --api-key when running the script

3. Install the dependency:
       pip install requests

USAGE:
    python project.py

    python project.py --location "Vestavia Hills, AL" --radius 2000

    python project.py --lat 33.4488 --lng -86.7880
"""

import os
import sys
import argparse
import textwrap
import requests

PLACES_NEARBY_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
PLACES_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"
GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"

DEFAULT_RADIUS_METERS = 1500


# ----------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------

def get_api_key(cli_key: str | None) -> str:
    key = cli_key or os.environ.get("GOOGLE_MAPS_API_KEY")
    if not key:
        print(
            "\nNo API key found.\n"
            "Set one with:  export GOOGLE_MAPS_API_KEY='your_key_here'\n"
            "or run again with:  --api-key your_key_here\n"
        )
        sys.exit(1)
    return key


def geocode_address(address: str, api_key: str) -> tuple[float, float] | None:
    """Turn a free-text address/city into (lat, lng)."""
    try:
        resp = requests.get(
            GEOCODE_URL,
            params={"address": address, "key": api_key},
            timeout=10,
        )
        data = resp.json()
    except requests.RequestException as e:
        print(f"Network error while geocoding: {e}")
        return None

    if data.get("status") != "OK":
        print(f"Geocoding failed: {data.get('status')} - {data.get('error_message', '')}")
        return None

    loc = data["results"][0]["geometry"]["location"]
    return loc["lat"], loc["lng"]


def search_nearby_restaurants(lat: float, lng: float, radius: int, api_key: str,
                               keyword: str | None = None) -> list[dict]:
    """Query Places Nearby Search for restaurants/food places, following pagination."""
    params = {
        "location": f"{lat},{lng}",
        "radius": radius,
        "type": "restaurant",
        "key": api_key,
    }
    if keyword:
        params["keyword"] = keyword

    results: list[dict] = []
    next_page_token = None

    while True:
        if next_page_token:
            params = {"pagetoken": next_page_token, "key": api_key}
            import time
            time.sleep(2)  # Required

        try:
            resp = requests.get(PLACES_NEARBY_URL, params=params, timeout=10)
            data = resp.json()
        except requests.RequestException as e:
            print(f"Network error while searching: {e}")
            break

        status = data.get("status")
        if status not in ("OK", "ZERO_RESULTS"):
            print(f"Places search failed: {status} - {data.get('error_message', '')}")
            break

        results.extend(data.get("results", []))
        next_page_token = data.get("next_page_token")

        if not next_page_token or len(results) >= 60:  # cap to keep prototype snappy
            break

    return results


def get_place_details(place_id: str, api_key: str) -> dict | None:
    fields = [
        "name", "formatted_address", "formatted_phone_number",
        "international_phone_number", "website", "rating",
        "user_ratings_total", "price_level", "opening_hours",
        "review", "url", "editorial_summary", "business_status",
    ]
    params = {
        "place_id": place_id,
        "fields": ",".join(fields),
        "key": api_key,
    }
    try:
        resp = requests.get(PLACES_DETAILS_URL, params=params, timeout=10)
        data = resp.json()
    except requests.RequestException as e:
        print(f"Network error while fetching details: {e}")
        return None

    if data.get("status") != "OK":
        print(f"Could not fetch details: {data.get('status')} - {data.get('error_message', '')}")
        return None

    return data.get("result")


def price_level_to_str(level) -> str:
    if level is None:
        return "N/A"
    return "$" * (level + 1) if level >= 0 else "N/A"


def stars(rating: float | None) -> str:
    if rating is None:
        return "Not rated"
    full = int(round(rating))
    return "★" * full + "☆" * (5 - full) + f"  ({rating})"




def print_header(title: str):
    print("\n" + "=" * 60)
    print(title)
    print("=" * 60)


def print_results_list(places: list[dict]):
    print_header(f"Nearby Restaurants & Food Places ({len(places)} found)")
    if not places:
        print("No results. Try a larger radius or different location.")
        return

    for i, place in enumerate(places, start=1):
        name = place.get("name", "Unknown")
        rating = place.get("rating")
        total = place.get("user_ratings_total", 0)
        price = price_level_to_str(place.get("price_level"))
        address = place.get("vicinity", "")
        open_now = place.get("opening_hours", {}).get("open_now")
        open_str = "Open now" if open_now is True else ("Closed now" if open_now is False else "Hours unknown")

        print(f"\n[{i}] {name}")
        print(f"    Rating: {stars(rating)}  |  {total} reviews  |  Price: {price}")
        print(f"    {address}")
        print(f"    {open_str}")


def print_place_details(details: dict):
    print_header(details.get("name", "Restaurant Details"))

    rating = details.get("rating")
    total = details.get("user_ratings_total", 0)
    print(f"Rating: {stars(rating)}  ({total} reviews)")
    print(f"Price level: {price_level_to_str(details.get('price_level'))}")

    status = details.get("business_status")
    if status:
        print(f"Status: {status.replace('_', ' ').title()}")

    address = details.get("formatted_address")
    if address:
        print(f"Address: {address}")

    phone = details.get("formatted_phone_number") or details.get("international_phone_number")
    if phone:
        print(f"Phone: {phone}")

    website = details.get("website")
    if website:
        print(f"Website: {website}")

    maps_url = details.get("url")
    if maps_url:
        print(f"Google Maps page (menu here if provided): {maps_url}")

    summary = details.get("editorial_summary", {}).get("overview")
    if summary:
        print("\nAbout:")
        print(textwrap.fill(summary, width=70, initial_indent="  ", subsequent_indent="  "))

    hours = details.get("opening_hours", {}).get("weekday_text")
    if hours:
        print("\nHours:")
        for line in hours:
            print(f"  {line}")

    reviews = details.get("review", []) or details.get("reviews", [])
    if reviews:
        print("\nTop reviews:")
        for r in reviews[:3]:
            author = r.get("author_name", "Anonymous")
            rtext = r.get("text", "").strip().replace("\n", " ")
            rrating = r.get("rating")
            snippet = textwrap.shorten(rtext, width=140, placeholder="...")
            print(f"  - {author} ({rrating}★): {snippet}")

    if not website and not maps_url:
        print("\nNo menu link available for this place in the API response.")
    else:
        print(
            "\nNote: Google's Places API doesn't return the menu data. "
            "Use the website or Google Maps link above to view an actual menu, "
            "if the business has published one."
        )


# ----------------------------------------------------------------------
# Main interactive loop
# ----------------------------------------------------------------------

def run_search_flow(api_key: str, lat: float, lng: float, radius: int, keyword: str | None = None):
    places = search_nearby_restaurants(lat, lng, radius, api_key, keyword)
    # Sort by rating (highest first), unrated places go last
    places.sort(key=lambda p: (p.get("rating") is None, -(p.get("rating") or 0)))
    return places


def interactive_menu(api_key: str, lat: float, lng: float, radius: int):
    keyword = None
    places = run_search_flow(api_key, lat, lng, radius, keyword)
    print_results_list(places)

    while True:
        print("\nOptions:")
        print("  [number]  View details for that restaurant")
        print("  r         Refresh / re-run the same search")
        print("  k         Search again with a keyword (e.g. 'sushi', 'vegan')")
        print("  n         New location")
        print("  q         Quit")
        choice = input("\n> ").strip().lower()

        if choice == "q":
            print("Goodbye!")
            break

        elif choice == "r":
            places = run_search_flow(api_key, lat, lng, radius, keyword)
            print_results_list(places)

        elif choice == "k":
            keyword = input("Enter a keyword (e.g. sushi, tacos, vegan, coffee): ").strip() or None
            places = run_search_flow(api_key, lat, lng, radius, keyword)
            print_results_list(places)

        elif choice == "n":
            return "new_location"

        elif choice.isdigit():
            idx = int(choice) - 1
            if 0 <= idx < len(places):
                place_id = places[idx].get("place_id")
                details = get_place_details(place_id, api_key)
                if details:
                    print_place_details(details)
            else:
                print("Invalid selection number.")

        else:
            print("Unrecognized option.")


def prompt_for_location(api_key: str, cli_args) -> tuple[float, float] | None:
    if cli_args.lat is not None and cli_args.lng is not None:
        return cli_args.lat, cli_args.lng

    if cli_args.location:
        coords = geocode_address(cli_args.location, api_key)
        if coords:
            return coords

    while True:
        raw = input(
            "\nEnter a location (address, city, zip code) "
            "or 'lat,lng' coordinates: "
        ).strip()
        if not raw:
            continue

        if "," in raw:
            parts = raw.split(",")
            if len(parts) == 2:
                try:
                    lat = float(parts[0].strip())
                    lng = float(parts[1].strip())
                    return lat, lng
                except ValueError:
                    pass  # fall through to geocoding attempt

        coords = geocode_address(raw, api_key)
        if coords:
            return coords
        print("Could not resolve that location. Try again.")


def main():
    parser = argparse.ArgumentParser(description="Find nearby restaurants using Google Maps.")
    parser.add_argument("--api-key", help="Google Maps API key (or set GOOGLE_MAPS_API_KEY env var)")
    parser.add_argument("--location", help="Address, city, or zip code to search near")
    parser.add_argument("--lat", type=float, help="Latitude (use with --lng)")
    parser.add_argument("--lng", type=float, help="Longitude (use with --lat)")
    parser.add_argument("--radius", type=int, default=DEFAULT_RADIUS_METERS,
                         help=f"Search radius in meters (default {DEFAULT_RADIUS_METERS})")
    args = parser.parse_args()

    api_key = get_api_key(args.api_key)

    print("=" * 60)
    print("Prototype)")
    print("=" * 60)

    while True:
        coords = prompt_for_location(api_key, args)
        if not coords:
            print("Could not determine a location. Exiting.")
            sys.exit(1)

        lat, lng = coords
        print(f"\nSearching near ({lat:.5f}, {lng:.5f}) within {args.radius}m...")

        result = interactive_menu(api_key, lat, lng, args.radius)
        if result == "new_location":
            # clear cli-provided location so the prompt asks fresh
            args.location = None
            args.lat = None
            args.lng = None
            continue
        else:
            break


if __name__ == "__main__":
    main()
