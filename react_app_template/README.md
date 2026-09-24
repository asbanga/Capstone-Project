# App Template

This template contains the basic Expo/React Native setup and the project structure from the API contract.

## Setup

```bash
npm install
npx expo start
```

## Project Structure

```text
App.js

src/
  api/
    client.js
    auth.js
    restaurants.js
    journal.js

  context/
    AuthContext.js

  navigation/
    AppNavigator.js

  screens/
    LoginScreen.js
    RegisterScreen.js
    MapScreen.js
    RestaurantDetailScreen.js
    JournalListScreen.js
    JournalEntryScreen.js

  components/
    RestaurantMarker.js
    RestaurantCard.js
    JournalEntryCard.js

  utils/
    location.js
    storage.js
```

## What Is Already Set Up

- Expo project configuration
- React Native entry point
- Basic app screen
- Required dependencies from the original template
- Folder and file structure for the application

## What Still Needs To Be Implemented

The files under `src/` 

The API endpoints and JSON structures should follow the Restaurant Journal API Contract.

## Configuration

`app.json` currently contains placeholder values for:

- iOS Google Maps API key
- Android Google Maps API key
- Backend API base URL

Replace these values

## Suggested Implementation Order

1. `src/api/client.js` and `src/api/auth.js`
2. `src/context/AuthContext.js`
3. `LoginScreen.js` and `RegisterScreen.js`
4. `src/utils/location.js`, `src/api/restaurants.js`, and `MapScreen.js`
5. `src/api/journal.js`
6. `RestaurantDetailScreen.js`, `JournalEntryScreen.js`, and `JournalListScreen.js`
7. Reusable components under `src/components/`
