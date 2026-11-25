// MAP SCREEN
// TODO: Build the main restaurant map screen.
//
// Responsibilities:
// - Request the user's location using src/utils/location.ts.
// - Call GET /restaurants/nearby.
// - Display restaurant results on a map.
// - Use RestaurantMarker and/or RestaurantCard as needed.
// - Pass the selected restaurant to restaurant/[placeId].
//
// This is the core application screen.




import { useEffect, useMemo, useRef, useState } from 'react';

import {
  Alert,
  StyleSheet,
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import MapView, { Marker, Region } from 'react-native-maps';
import * as Location from 'expo-location';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchNearbyRestaurants } from '@/api/restaurants';
import { useNearbyRestaurants } from '@/hooks/use-nearby-restaurants';
import { Restaurant } from '@/api/types';
import { Coordinates } from '@/types/restaurant';
import RestaurantMarker from '@/components/restaurant-marker';
import ToolTips from '@/components/tooltips-icon';
import { router } from 'expo-router';
// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const DISTANCES = [2.5, 5, 10, 15, 25];

const MAX_DISTANCE = 50;
const EARTH_RADIUS_MILES = 3958.8;

// Fallback coordinates if location permission is denied.
const FALLBACK_LOCATION = {
  latitude: 33.5207,
  longitude: -86.8025,

};

// --------------------------------------------------
// DEMO RESTAURANT DATA
//
// These are fictional restaurants. Their distances and
// coordinates are generated relative to the user's location.
// --------------------------------------------------


const DEMO_RESTAURANTS = [
  // 0–2.5 miles
  { id: '1', name: 'The Corner Bistro', distance: 0.4, bearing: 25, rating: 4.6, price: '$$', category: 'American' },
  { id: '2', name: 'Little Italy Pizza', distance: 0.9, bearing: 145, rating: 4.3, price: '$$', category: 'Italian' },
  { id: '3', name: 'Green Leaf Cafe', distance: 1.8, bearing: 265, rating: 4.7, price: '$', category: 'Cafe' },

  // 2.5–5 miles
  { id: '4', name: 'Taco Junction', distance: 2.8, bearing: 80, rating: 4.2, price: '$', category: 'Mexican' },
  { id: '5', name: 'Golden Dragon', distance: 3.3, bearing: 195, rating: 4.1, price: '$$', category: 'Chinese' },
  { id: '6', name: 'The Daily Grind', distance: 3.9, bearing: 315, rating: 4.7, price: '$', category: 'Coffee' },
  { id: '7', name: 'Smoky Mountain BBQ', distance: 4.5, bearing: 120, rating: 4.5, price: '$$', category: 'Barbecue' },
  { id: '8', name: 'Sushi Harbor', distance: 4.9, bearing: 235, rating: 4.4, price: '$$$', category: 'Japanese' },

  // 5–10 miles
  { id: '9', name: 'Main Street Diner', distance: 5.8, bearing: 15, rating: 4.6, price: '$', category: 'American' },
  { id: '10', name: 'Pasta House', distance: 6.7, bearing: 160, rating: 4.3, price: '$$', category: 'Italian' },
  { id: '11', name: 'Spice Route', distance: 7.9, bearing: 285, rating: 4.7, price: '$$', category: 'Indian' },
  { id: '12', name: 'Wing Station', distance: 8.6, bearing: 65, rating: 3.9, price: '$', category: 'Fast Food' },
  { id: '13', name: 'Pho Garden', distance: 9.5, bearing: 220, rating: 4.5, price: '$$', category: 'Vietnamese' },

  // 10–15 miles
  { id: '14', name: 'The Breakfast Spot', distance: 10.8, bearing: 100, rating: 4.8, price: '$$', category: 'Breakfast' },
  { id: '15', name: 'El Camino', distance: 11.6, bearing: 250, rating: 4.2, price: '$$', category: 'Mexican' },
  { id: '16', name: 'Burger Barn', distance: 12.9, bearing: 35, rating: 4.0, price: '$', category: 'Fast Food' },
  { id: '17', name: 'Bluebird Coffee', distance: 14.2, bearing: 175, rating: 4.9, price: '$', category: 'Coffee' },
  { id: '18', name: 'Olive Tree Kitchen', distance: 14.8, bearing: 330, rating: 4.4, price: '$$', category: 'Mediterranean' },

  // 15–25 miles
  { id: '19', name: 'Riverstone Grill', distance: 16.5, bearing: 55, rating: 4.5, price: '$$', category: 'American' },
  { id: '20', name: 'Seoul Garden', distance: 18.2, bearing: 210, rating: 4.6, price: '$$', category: 'Korean' },
  { id: '21', name: 'The Rustic Spoon', distance: 20.4, bearing: 300, rating: 4.3, price: '$$', category: 'Southern' },
  { id: '22', name: 'Coastal Catch', distance: 23.7, bearing: 135, rating: 4.7, price: '$$$', category: 'Seafood' },
  { id: '23', name: 'Curry House', distance: 24.6, bearing: 350, rating: 4.4, price: '$$', category: 'Indian' },

  // 25–50 miles
  { id: '24', name: 'Mountain View Cafe', distance: 28, bearing: 75, rating: 4.2, price: '$', category: 'Cafe' },
  { id: '25', name: 'Firehouse BBQ', distance: 32, bearing: 190, rating: 4.8, price: '$$', category: 'Barbecue' },
  { id: '26', name: 'Tokyo Table', distance: 37, bearing: 270, rating: 4.5, price: '$$$', category: 'Japanese' },
  { id: '27', name: 'The Harvest Kitchen', distance: 43, bearing: 110, rating: 4.6, price: '$$', category: 'Farm-to-table' },
  { id: '28', name: 'Pizzeria Roma', distance: 48, bearing: 320, rating: 4.3, price: '$$', category: 'Italian' },
];
const Restaurants: Restaurant[] = []

// --------------------------------------------------
// GEOGRAPHIC CALCULATIONS
// --------------------------------------------------

// Generate a coordinate a specified distance and bearing
// from a starting coordinate.

// Calculate the actual distance between two coordinates
// using the Haversine formula.
function calculateDistanceMiles(
  point1: { latitude: number; longitude: number },
  point2: { latitude: number; longitude: number }
) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const lat1 = toRadians(point1.latitude);
  const lat2 = toRadians(point2.latitude);

  const deltaLat = toRadians(point2.latitude - point1.latitude);
  const deltaLon = toRadians(point2.longitude - point1.longitude);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_MILES * c;
}

// Generate all demo restaurants around the user's coordinates.


// --------------------------------------------------
// MAP SCREEN
// --------------------------------------------------

export default function MapScreen() {
  const [distance, setDistance] = useState(15);
  const [distanceMenuVisible, setDistanceMenuVisible] = useState(false);

  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customDistanceText, setCustomDistanceText] = useState('15');

  const [hasLocationPermission, setHasLocationPermission] = useState(false);

  const [userLocation, setUserLocation] = useState(FALLBACK_LOCATION);

  const mapRef = useRef<MapView>(null);

  const insets = useSafeAreaInsets();

  // Request permission and retrieve the user's location.
  useEffect(() => {
    let isMounted = true;

    const requestLocationPermission = async () => {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();

        if (!isMounted) return;

        const permissionGranted = status === 'granted';
        setHasLocationPermission(permissionGranted);

        if (permissionGranted) {
          const currentLocation =
            await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });

          if (!isMounted) return;

          setUserLocation({
            latitude: currentLocation.coords.latitude,
            longitude: currentLocation.coords.longitude,
          });
        }
      } catch (error) {
        console.warn('Unable to retrieve user location:', error);
      }
    };

    requestLocationPermission();

    return () => {
      isMounted = false;
    };
  }, []);

  // Recenter the map whenever the user's location changes.
  useEffect(() => {
    const region: Region = {
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      latitudeDelta: 0.15,
      longitudeDelta: 0.15,
    };

    mapRef.current?.animateToRegion(region, 1000);
  }, [userLocation]);

  // Apply a custom radius.
  const applyCustomDistance = () => {
    const enteredDistance = Number(customDistanceText);

    if (
      !Number.isFinite(enteredDistance) ||
      enteredDistance <= 0 ||
      enteredDistance > MAX_DISTANCE
    ) {
      Alert.alert(
        'Invalid distance',
        'Please enter a distance greater than 0 and no greater than 50 miles.'
      );
      return;
    }

    setDistance(enteredDistance);
    setCustomModalVisible(false);
  };

  const userOrigin: Coordinates = {
    latitude: userLocation.latitude,
    longitude: userLocation.longitude
  }
 

 const response = fetchNearbyRestaurants(userLocation.latitude,userLocation.longitude,distance)
 response.then(({results}) => Restaurants.push(...results))
  

  function generateDemoPlaces(
  origin: { latitude: number; longitude: number; }
) {
  
  return Restaurants.map((restaurant) => {
    const coordinate ={
      latitude: origin.latitude,
      longitude: origin.longitude,
      
  };

    return {
      ...restaurant,
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
      distanceMiles: calculateDistanceMiles(origin, coordinate),
    };
  });
}
 // Generate demo locations whenever the origin changes.
  const places = useMemo(
    () => generateDemoPlaces(userLocation),
    [userLocation]
  );

  // Only display restaurants within the selected radius.
  const visiblePlaces = useMemo(
    () => places.filter((place) => place.distanceMiles <= distance),
    [places, distance]
  );
  
  return (
    <View style={styles.container}>
      {/* MAP */}

      {/* MAP */}

      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: FALLBACK_LOCATION.latitude,
          longitude: FALLBACK_LOCATION.longitude,
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        }}
        userInterfaceStyle="dark"
        customMapStyle={darkMapStyle}
        showsUserLocation={hasLocationPermission}
        showsMyLocationButton={false}
        showsCompass={true}
        zoomEnabled
        scrollEnabled
        rotateEnabled
        pitchEnabled
      >
        {/* DEMO RESTAURANT MARKERS */}

        {visiblePlaces.map((place) => (
          <Marker
            key={place.place_id}
            coordinate={{
              latitude: place.latitude,
              longitude: place.longitude,
            }}
            title={place.name}
            description={`${place.google_rating} stars • ${place.distanceMiles.toFixed(1)} miles away`}
            description={`${place.google_rating} stars • ${place.distanceMiles.toFixed(1)} miles away`}
            pinColor="#ef4444"
          />
        ))}
      </MapView>

      {/* SEARCH AND PROFILE CONTROLS */}

      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable
          style={styles.search}
          onPress={() => {
            // CHANGED: Dedicated search page.
            router.push('/search');
          }}
          accessibilityRole="button"
          accessibilityLabel="Search places"
        >
          <Text style={styles.searchIcon}>⌕</Text>
          <Text style={styles.searchPlaceholder}>Search places...</Text>
        </Pressable>

        <Pressable
          style={styles.profileButton}
          // onPress={() => router.push('/profile')}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          <Text style={styles.profileIcon}>♙</Text>
        </Pressable>
      </View>
      <View style = {[styles.topBar, {top: insets.top + 60}, {left: insets.left + 345}]}>
        <Pressable  onPress = {() => router.push('/tool-tips')}
        accessibilityRole="button"
        accessibilityLabel="Open tool-tips">
          <ToolTips>
            
          </ToolTips>
        </Pressable>

      </View>

      {/* SEARCH RADIUS DROPDOWN */}

      <View style={[styles.distanceContainer, { top: insets.top + 56 }]}>
        <Pressable
          style={styles.distanceButton}
          onPress={() => setDistanceMenuVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Search radius ${distance} miles`}
        >
          <Text style={styles.distanceText}>
            {distance} Mi.
          </Text>
          <Text style={styles.chevron}>▾</Text>
        </Pressable>
      </View>

      {/* DISTANCE MENU */}

      {/* DISTANCE MENU */}

      <Modal
        visible={distanceMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDistanceMenuVisible(false)}
      >
        <Pressable
          style={[
            styles.modalBackdrop,
            { paddingTop: insets.top + 56 },
          ]}
          onPress={() => setDistanceMenuVisible(false)}
        >
          <View style={styles.dropdown}>
            <Text style={styles.dropdownTitle}>Search radius</Text>

            <FlatList
              data={DISTANCES}
              keyExtractor={(item) => String(item)}
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.distanceOption,
                    distance === item && styles.selectedOption,
                  ]}
                  onPress={() => {
                    setDistance(item);
                    setDistanceMenuVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      distance === item && styles.selectedOptionText,
                    ]}
                  >
                    {item} miles
                  </Text>

                  {distance === item && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </Pressable>
              )}
            />

            {/* CUSTOM DISTANCE OPTION */}

            <Pressable
              style={styles.distanceOption}
              onPress={() => {
                setDistanceMenuVisible(false);
                setCustomDistanceText(String(distance));
                setCustomModalVisible(true);
              }}
            >
              <Text style={styles.optionText}>Custom...</Text>
              <Text style={styles.customArrow}>›</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* CUSTOM DISTANCE INPUT */}

      <Modal
        visible={customModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.customModalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCustomModalVisible(false)}
          />

          <View style={styles.customModal}>
            <Text style={styles.customModalTitle}>
              Custom Search Radius
            </Text>

            <Text style={styles.customModalDescription}>
              Enter a distance between 0 and 50 miles.
            </Text>

            <View style={styles.customInputContainer}>
              <TextInput
                style={styles.customInput}
                value={customDistanceText}
                onChangeText={setCustomDistanceText}
                placeholder="Enter miles"
                placeholderTextColor="#777777"
                keyboardType="decimal-pad"
                maxLength={6}
                autoFocus
                selectTextOnFocus
              />

              <Text style={styles.milesSuffix}>miles</Text>
            </View>

            <View style={styles.customButtonRow}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setCustomModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={styles.applyButton}
                onPress={applyCustomDistance}
              >
                <Text style={styles.applyButtonText}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// --------------------------------------------------
// DARK MAP STYLE
// --------------------------------------------------

const darkMapStyle = [
  {
    elementType: 'geometry',
    stylers: [{ color: '#171717' }],
  },
  {
    elementType: 'labels.text.fill',
    stylers: [{ color: '#b8a99a' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#71451f' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#173c2b' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }],
  },
];

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },

  // Top controls

  topBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  search: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderColor: '#888888',
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 8,
  },

  searchIcon: {
    color: '#42baff',
    fontSize: 20,
    marginRight: 6,
  },

  searchPlaceholder: {
    color: '#bdbdbd',
    fontSize: 12,
  },

  profileButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#151515',
    borderColor: '#888888',
    borderWidth: 1,
    borderRadius: 23,
  },

  profileIcon: {
    color: '#ffffff',
    fontSize: 27,
  },

  // Distance selector

  distanceContainer: {
    position: 'absolute',
    left: 18,
  },

  distanceButton: {
    minWidth: 62,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 20,
    backgroundColor: '#242424',
    borderColor: '#777777',
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  distanceText: {
    color: '#ffffff',
    fontSize: 11,
  },

  chevron: {
    color: '#ffffff',
    fontSize: 12,
  },

  // Distance modal

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingLeft: 18,
  },

  dropdown: {
    width: 210,
    maxHeight: 380,
    backgroundColor: '#202020',
    borderColor: '#555555',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },

  dropdownTitle: {
    color: '#aaaaaa',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },

  distanceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 5,
  },

  selectedOption: {
    backgroundColor: '#303b43',
  },

  optionText: {
    color: '#ffffff',
    fontSize: 14,
  },

  selectedOptionText: {
    color: '#42baff',
  },

  checkmark: {
    color: '#42baff',
  },

  customArrow: {
    color: '#aaaaaa',
    fontSize: 20,
  },

  // Custom distance modal

  customModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  customModal: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#202020',
    borderColor: '#555555',
    borderWidth: 1,
    borderRadius: 10,
    padding: 20,
  },

  customModalTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },

  customModalDescription: {
    color: '#aaaaaa',
    fontSize: 13,
    marginBottom: 18,
  },

  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderColor: '#666666',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    marginBottom: 20,
  },

  customInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
    paddingVertical: 12,
  },

  milesSuffix: {
    color: '#aaaaaa',
    fontSize: 14,
    marginLeft: 8,
  },

  customButtonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },

  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#666666',
  },

  cancelButtonText: {
    color: '#cccccc',
    fontSize: 14,
  },

  applyButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    backgroundColor: '#287eae',
  },

  applyButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
