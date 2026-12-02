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

import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useNearbyRestaurants } from '@/hooks/use-nearby-restaurants';
import { describeRestaurant, MAX_MAP_PINS, restaurantRouteParams } from '@/services/restaurant-source';
import ProfileModal from '@/components/profile-modal'; // NEW
import { DISTANCES, MAX_DISTANCE, FALLBACK_LOCATION, useSearchRadius } from '@/context/SearchRadiusContext';

// CHANGED: Coordinates and demo place generation are shared with Search.

// --------------------------------------------------
// MAP SCREEN
// --------------------------------------------------

export default function MapScreen() {
  // CHANGED: Share the selected radius with the Search screen.
  const { distance, setDistance, origin: userLocation, setOrigin: setUserLocation } = useSearchRadius();
  const router = useRouter();
  const [profileVisible, setProfileVisible] = useState(false); // NEW
  const [distanceMenuVisible, setDistanceMenuVisible] = useState(false);

  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customDistanceText, setCustomDistanceText] = useState('15');

  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [locationReady, setLocationReady] = useState(false);


  const mapRef = useRef<MapView>(null);

  const insets = useSafeAreaInsets();

  // Demo data or GET /restaurants/nearby, depending on USE_MOCK_API.
  const { restaurants: places, loading, error } = useNearbyRestaurants(userLocation, distance);

  // Only display restaurants within the selected radius.
  const visiblePlaces = useMemo(
    () => places
      .filter((place) => place.distance_miles <= distance)
      .sort((a, b) => a.distance_miles - b.distance_miles)
      .slice(0, MAX_MAP_PINS),
    [places, distance]
  );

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
          setLocationReady(true);
        }
      } catch (error) {
        console.warn('Unable to retrieve user location:', error);
      }
    };

    requestLocationPermission();

    return () => {
      isMounted = false;
    };
  }, [setUserLocation]);

  const animateMapTo = (center: typeof userLocation) => {
    // Fit the selected radius on screen; padding accounts for the app controls.
    const latitudeDelta = Math.max(0.025, (distance * 2) / 69 * 1.25);
    const longitudeDelta = Math.max(0.025, (distance * 2) / (69 * Math.cos(center.latitude * Math.PI / 180)) * 1.25);
    mapRef.current?.animateToRegion({
      latitude: center.latitude,
      longitude: center.longitude,
      latitudeDelta,
      longitudeDelta,
    }, 700);
  };

  // Center on location updates and fit the latest selected radius.
  useEffect(() => {
    if (locationReady) animateMapTo(userLocation);
  }, [locationReady, userLocation, distance]);

  const recenterMap = async () => {
    if (!hasLocationPermission) {
      animateMapTo(userLocation);
      return;
    }
    try {
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const center = { latitude: current.coords.latitude, longitude: current.coords.longitude };
      setUserLocation(center);
      setLocationReady(true);
      animateMapTo(center);
    } catch (error) {
      console.warn('Unable to refresh location:', error);
      animateMapTo(userLocation);
    }
  };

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

  return (
    <View style={styles.container}>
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
        {/* RESTAURANT MARKERS */}

        {visiblePlaces.map((place) => (
          <Marker
            key={place.place_id}
            coordinate={{
              latitude: place.latitude,
              longitude: place.longitude,
            }}
            title={place.name}
            description={describeRestaurant(place)}
            pinColor="#ef4444"
            // CHANGED: Open the same detail route as list results.
            onPress={() => router.push({ pathname: '/restaurant/[placeId]', params: restaurantRouteParams(place) })}
          />
        ))}
      </MapView>

      <Pressable
        style={[styles.recenterButton, { bottom: insets.bottom + 24 }]}
        onPress={() => void recenterMap()}
        accessibilityRole="button"
        accessibilityLabel="Recenter map on your location and search radius"
      >
        <Text style={styles.recenterIcon}>◎</Text>
      </Pressable>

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
          onPress={() => setProfileVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          <Text style={styles.profileIcon}>♙</Text>
        </Pressable>
      </View>

      {/* NEW: Profile modal displays the signed-in or signed-out state. */}
      <ProfileModal visible={profileVisible} onClose={() => setProfileVisible(false)} />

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

      {/* LOADING / ERROR STATUS (real data only; demo data loads instantly) */}

      {(loading || error) && (
        <View
          style={[styles.statusBanner, { top: insets.top + 104 }]}
          accessibilityLiveRegion="polite"
        >
          <Text style={[styles.statusText, error ? styles.statusError : null]}>
            {error ?? 'Loading restaurants…'}
          </Text>
        </View>
      )}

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
    borderWidth: 1.5,
    borderRadius: 23,
  },

  profileIcon: {
    color: '#ffffff',
    fontSize: 27,
  },

  recenterButton: {
    position: 'absolute',
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#151515',
    borderColor: '#888888',
    borderWidth: 1.5,
  },

  recenterIcon: {
    color: '#42baff',
    fontSize: 28,
    lineHeight: 32,
  },

  // Distance selector

  distanceContainer: {
    position: 'absolute',
    left: 12,
  },

  statusBanner: {
    position: 'absolute',
    left: 12,
    right: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },

  statusText: {
    fontSize: 14,
    color: '#374151',
    textAlign: 'center',
  },

  statusError: {
    color: '#b91c1c',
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
