# Hot Food Near You: mobile app

Expo (SDK 58) + React Native app, written in TypeScript with Expo Router. It talks only to
our backend; API endpoints and JSON shapes follow the API contract
(`CapstoneAPIContract.pdf` at the repo root).

## Setup

```bash
cd frontend
npm ci
cp .env.example .env   # then fill in values; never commit .env
npx expo start  # if Expo Go does not load the app, try 'npx expo start --tunnel'
```

Open the app in Expo Go (logged in with `npx expo login` and in the Expo Go app). Expo Go
must be the SDK 58 version: update it from the App Store or Play Store if it asks you to.
After pulling a dependency change, run `npm ci` again.
Add dependencies with `npx expo install <package>`, not `npm install <package>`.

## Checks

```bash
npm run lint        # expo lint
npm run typecheck   # tsc --noEmit (run `npx expo start` once first to generate expo-env.d.ts)
npx expo-doctor     # after any dependency change
```

## Project structure

```text
app.config.ts          reads .env (Maps key, API URL, mock mode); static config is in app.json

src/
  app/                 routes: every file is a screen, _layout.tsx files are navigators
    _layout.tsx          root stack (will switch between auth and the main app)
    (auth)/
      login.tsx
      register.tsx
    (tabs)/
      index.tsx          map
      my-list.tsx        journal list
    restaurant/
      [placeId].tsx      restaurant detail
    journal-entry.tsx    add/edit journal entry (modal)

  api/                 network calls only, no UI
    client.ts
    auth.ts
    restaurants.ts
    journal.ts

  context/
    auth-context.tsx   logged-in user, register/login/logout

  components/          presentational only, no API calls
    restaurant-marker.tsx
    restaurant-card.tsx
    journal-entry-card.tsx
    themed-text.tsx, themed-view.tsx, app-tabs.tsx
    placeholder-screen.tsx   temporary; delete once screens are built

  utils/
    location.ts        wraps expo-location
    storage.ts         wraps expo-secure-store (access token)

  constants/theme.ts   colors, fonts, spacing
  hooks/               color scheme and theme hooks
```

Every file in `src/api`, `src/context`, `src/utils`, and the three restaurant/journal
components is a stub: its header comment is the spec. Route files render a placeholder
so the app runs and you can navigate between screens.

## Configuration

Values come from `.env` (see `.env.example`), read in `app.config.ts`:

- `GOOGLE_MAPS_ANDROID_KEY`: Maps SDK for Android key, restricted in GCP. iOS uses Apple
  Maps and needs no key. Expo Go doesn't need it either.
- `API_BASE_URL`: our backend, including `/api/v1`. Use your computer's LAN IP on a phone.
- `USE_MOCK_API`: `true` (the default) shows Nick's demo restaurants. `false` loads real
  ones from `GET /restaurants/nearby`, so the backend must be running.

The app never calls Google Places directly; the backend does.

### Using the real backend from a phone or simulator

1. Start the backend so other devices can reach it (from `backend/`):
   `uv run fastapi dev app/main.py --host 0.0.0.0`. Plain `fastapi dev` listens on
   localhost only, and the app shows "Can't reach the server".
2. In `frontend/.env`, set `USE_MOCK_API=false` and
   `API_BASE_URL=http://<your-LAN-IP>:8000/api/v1`. On macOS, `ipconfig getifaddr en0`
   prints the IP. Your phone must be on the same Wi-Fi.
3. Restart Expo (`npx expo start`) after changing `.env`. It's read only at startup.

Your LAN IP changes between networks (home vs campus), so update `.env` when you move.

## Suggested implementation order

1. `src/api/client.ts` and `src/api/auth.ts`
2. `src/context/auth-context.tsx`, then `(auth)/login.tsx` and `(auth)/register.tsx`
3. `src/utils/location.ts`, `src/api/restaurants.ts`, and `(tabs)/index.tsx`
4. `src/api/journal.ts`
5. `restaurant/[placeId].tsx`, `journal-entry.tsx`, and `(tabs)/my-list.tsx`
6. Reusable components under `src/components/`
