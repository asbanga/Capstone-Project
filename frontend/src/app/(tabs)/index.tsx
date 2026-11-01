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

import { useState } from 'react';

import {
  StyleSheet, 
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
} from 'react-native';

import MapView, { Marker } from 'react-native-maps';

import { useRouter } from 'expo-router';

import { useSafeAreaInsets } from 'react-native-safe-area-context'

import RestaurantMarker from '@/components/restaurant-marker';

const DISTANCES = [1, 5, 10, 15, 25, 50];

const places = [
  {id: '1',
    name: 'Restaurant 1',
    latitude: 33.521,
    longitude: -86.803,
  },

  {id: '2',
    name: 'Restaurant 2',
    latitude: 33.516,
    longitude: -86.810,
  },

  {id: '3',
    name: 'Restaurant 3',
    latitude: 33.526,
    longitude: -86.795,
  }
];

export default function MapScreen() {
  const [distance, setDistance] = useState(15);
  const [distanceMenuVisible, setDistanceMenuVisible] = useState(false)
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: 33.5207,
          longitude: -86.8025,
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        }}
        userInterfaceStyle="dark"
        customMapStyle={darkMapStyle}
        showsUserLocation={false}
        showsMyLocationButton={false}
        zoomEnabled
        scrollEnabled
        rotateEnabled
        pitchEnabled
      >
        {places.map((place) => (
          <Marker
            key={place.id}
            coordinate={{
              latitude: place.latitude,
              longitude: place.longitude,
            }}
          >
            <RestaurantMarker/>
          </Marker>
        ))}
      </MapView>

      {/* Search and profile controls */}
      <View style={[styles.topBar, { top: insets.top + 8},]}>
        <Pressable
          style={styles.search}
          onPress={() => {
            // Connect this to your search screen or search overlay.
          }}
          accessibilityRole="button"
          accessibilityLabel="Search places"
        >
          <Text style={styles.searchIcon}>⌕</Text>
          <Text style={styles.searchPlaceholder}>Search places...</Text>
        </Pressable>

        <Pressable
          style={styles.profileButton}
          //onPress={() => router.push('/profile')}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          <Text style={styles.profileIcon}>♙</Text>
        </Pressable>
      </View>

      {/* Search radius dropdown */}
      <View style={[styles.distanceContainer, { top: insets.top + 52},]}>
        <Pressable
          style={styles.distanceButton}
          onPress={() => setDistanceMenuVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Search radius ${distance} miles`}
        >
          <Text style={styles.distanceText}>{distance} Mi.</Text>
          <Text style={styles.chevron}>▾</Text>
        </Pressable>
      </View>

      <Modal
        visible={distanceMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDistanceMenuVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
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
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },
  topBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  search: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderColor: '#888888',
    borderWidth: 1,
    borderRadius: 4,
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
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#151515',
    borderColor: '#888888',
    borderWidth: 1,
    borderRadius: 18,
  },
  profileIcon: {
    color: '#ffffff',
    fontSize: 21,
  },
  distanceContainer: {
    position: 'absolute',
    top: 56,
    left: 18,
  },
  distanceButton: {
    minWidth: 62,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#242424',
    borderColor: '#777777',
    borderWidth: 1,
    borderRadius: 5,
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
    paddingTop: 96,
    paddingLeft: 18,
  },
  dropdown: {
    width: 180,
    maxHeight: 320,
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
});
