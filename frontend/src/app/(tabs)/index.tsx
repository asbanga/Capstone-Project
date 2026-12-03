/**
 * Map Screen
 *
 * Displays nearby restaurants on an interactive map and provides navigation
 * to restaurant details, Search, and the profile modal.
 *
 * Responsibilities:
 * - Obtain foreground location permission and store the search origin in
 *   SearchRadiusContext, using fallback coordinates for the demo when needed.
 * - Render nearby restaurants supplied by useNearby, filtered to the shared
 *   search radius and capped to limit the number of visible map markers.
 * - Color markers by journal status and navigate with the selected restaurant's
 *   existing data because the API has no single-restaurant detail endpoint.
 * - Recenter the map after location changes, permission updates, or radius
 *   changes, and provide preset and custom distance controls.
 *
 * Nearby data comes from either the demo source or GET /restaurants/nearby,
 * depending on the application's data-source configuration.
 */

import { useEffect, useMemo, useRef, useState } from 'react';

import { Ionicons } from '@expo/vector-icons';

import {
  AppState,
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
import { useNearby } from '@/context/nearby-restaurants-context';
import { describeRestaurant, MAX_MAP_PINS, restaurantRouteParams } from '@/services/restaurant-source';
import ProfileModal from '@/components/profile-modal';
import { DISTANCES, MAX_DISTANCE, FALLBACK_LOCATION, useSearchRadius } from '@/context/SearchRadiusContext';
import { STATUS_COLORS } from '@/utils/journal-groups';

const NOT_IN_JOURNAL_PIN = '#ef4444';

export default function MapScreen() {
  const {
    distance,
    setDistance,
    origin: userLocation,
    setOrigin: setUserLocation,
    fallBackToDefaultLocation,
  } = useSearchRadius();
  const router = useRouter();
  const [profileVisible, setProfileVisible] = useState(false);
  const [distanceMenuVisible, setDistanceMenuVisible] = useState(false);

  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customDistanceText, setCustomDistanceText] = useState('15');

  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [locationReady, setLocationReady] = useState(false);

  const mapRef = useRef<MapView>(null);

  const insets = useSafeAreaInsets();

  // Demo data or GET /restaurants/nearby (depending on USE_MOCK_API), shared with Search.
  const { restaurants: places, loading, error } = useNearby();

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
        } else {
          // Continue the demo with fallback coordinates when permission is denied.
          fallBackToDefaultLocation();
        }
      } catch (error) {
        console.warn('Unable to retrieve user location:', error);
        if (isMounted) fallBackToDefaultLocation();
      }
    };

    requestLocationPermission();

    return () => {
      isMounted = false;
    };
  }, [setUserLocation, fallBackToDefaultLocation]);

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
    try {
      // Recheck permissions because they may have changed in Profile or device Settings.
      const [permission, servicesEnabled] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.hasServicesEnabledAsync(),
      ]);

      const gpsAvailable =
        permission.granted && servicesEnabled;

      setHasLocationPermission(gpsAvailable);

      if (!gpsAvailable) {
        // Continue displaying demo results when GPS is unavailable.
        fallBackToDefaultLocation();
        setLocationReady(true);

        animateMapTo(FALLBACK_LOCATION);
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const center = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      };

      // Update the shared origin so Search also uses the new location.
      setUserLocation(center);
      setLocationReady(true);

      animateMapTo(center);
    } catch (error) {
      console.warn('Unable to refresh location:', error);

      // Fall back to demo coordinates if GPS retrieval fails.
      fallBackToDefaultLocation();
      setLocationReady(true);
      animateMapTo(FALLBACK_LOCATION);
    }
  };

  const appState = useRef(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState) => {
        const wasAway =
          appState.current === 'background' ||
          appState.current === 'inactive';

        if (wasAway && nextState === 'active') {
          void recenterMap();
        }

        appState.current = nextState;
      }
    );

    return () => {
      subscription.remove();
    };
  }, [recenterMap]);

  // Reject invalid custom distances before updating the shared radius.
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
        showsUserLocation={hasLocationPermission}
        showsMyLocationButton={false}
        showsCompass={true}
        zoomEnabled
        scrollEnabled
        rotateEnabled
        pitchEnabled
      >

        {visiblePlaces.map((place) => (
          <Marker
            // Status in the key: Android often won't redraw a marker when only pinColor changes.
            key={`${place.place_id}:${place.journal_status ?? 'none'}`}
            coordinate={{
              latitude: place.latitude,
              longitude: place.longitude,
            }}
            title={place.name}
            description={describeRestaurant(place)}
            pinColor={place.journal_status ? STATUS_COLORS[place.journal_status] : NOT_IN_JOURNAL_PIN}
            onPress={() => router.push({ pathname: '/restaurant/[placeId]', params: restaurantRouteParams(place) })}
          />
        ))}
      </MapView>

      <Pressable
        style={[styles.recenterButton, { bottom: insets.bottom + 21 }]}
        onPress={() => void recenterMap()}
        accessibilityRole="button"
        accessibilityLabel="Recenter map on your location and search radius"
      >
        <Ionicons name="locate-outline" size={30} color="#42baff" />
      </Pressable>

      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable
          style={styles.search}
          onPress={() => {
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

      <ProfileModal
        visible={profileVisible}
        onClose={() => setProfileVisible(false)}

        onLocationEnabled={() => {
          void recenterMap();
        }}
      />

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },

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
