
import React, { useCallback, useEffect, useState } from 'react';

import {
  AppState,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';

type Props = {
  visible: boolean;
  onClose: () => void;
  onLocationEnabled?: () => void;
};

type LocationStatus =
  | 'checking'
  | 'enabled'
  | 'permission-required'
  | 'services-disabled'
  | 'error';

export default function ProfileModal({
  visible,
  onClose,
  onLocationEnabled,
}: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  // NEW: Track location permission and service availability.
  const [locationStatus, setLocationStatus] =
    useState<LocationStatus>('checking');

  const [canAskAgain, setCanAskAgain] = useState(true);
  const [requestingLocation, setRequestingLocation] = useState(false);

  // Existing navigation.
  const go = (path: '/login' | '/register') => {
    onClose();
    router.push(path);
  };

  // Check whether location services are available
  // and whether the app has foreground location permission.
  const checkLocation = useCallback(async () => {
    try {
      const [permission, servicesEnabled] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.hasServicesEnabledAsync(),
      ]);

      setCanAskAgain(permission.canAskAgain);

      if (!servicesEnabled) {
        setLocationStatus('services-disabled');
      } else if (permission.granted) {
        setLocationStatus('enabled');
      } else {
        setLocationStatus('permission-required');
      }
    } catch (error) {
      console.warn('Unable to check location services:', error);
      setLocationStatus('error');
    }
  }, []);

  // Check status when the profile opens.
  // Refresh again when returning from device Settings.
  useEffect(() => {
    if (!visible) return;

    setLocationStatus('checking');
    void checkLocation();

    const subscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state === 'active') {
          void checkLocation();
        }
      }
    );

    return () => {
      subscription.remove();
    };
  }, [visible, checkLocation]);

  const enableLocation = async () => {
    if (requestingLocation) return;

    setRequestingLocation(true);

    try {
      if (
        locationStatus === 'services-disabled' ||
        !canAskAgain
      ) {
        // Permission blocked or device location services off.
        await Linking.openSettings();
        return;
      }

      // CHANGED: Notify Map after successful permission approval.
      const permission =
        await Location.requestForegroundPermissionsAsync();

      await checkLocation();

      if (
        permission.granted &&
        (await Location.hasServicesEnabledAsync())
      ) {
        onLocationEnabled?.();
      }
    } catch (error) {
      console.warn('Unable to enable location:', error);
      setLocationStatus('error');
    } finally {
      setRequestingLocation(false);
    }
  };

  const locationMessage =
    locationStatus === 'enabled'
      ? 'Location Services Enabled'
      : locationStatus === 'checking'
        ? 'Checking location services...'
        : locationStatus === 'services-disabled'
          ? 'Device location services are turned off.'
          : locationStatus === 'permission-required'
            ? 'Location permission is not enabled.'
            : 'Unable to determine location status.';

  const showLocationButton =
    locationStatus !== 'enabled' &&
    locationStatus !== 'checking';

  const locationButtonText =
    locationStatus === 'services-disabled' ||
      !canAskAgain
      ? 'Open Settings'
      : locationStatus === 'error'
        ? 'Try Again'
        : 'Enable Location';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close profile"
        />

        <View
          style={[
            styles.panel,
            { marginTop: insets.top + 48 },
          ]}
        >
          <Pressable
            onPress={onClose}
            style={styles.close}
            accessibilityLabel="Close profile"
          >
            <Text style={styles.closeText}>✕</Text>
          </Pressable>

          <Text style={styles.avatar}>♙</Text>

          {user ? (
            <>
              <Text style={styles.heading}>Signed in</Text>

              <Text style={styles.email} numberOfLines={2}>
                {user.email}
              </Text>

              <Pressable
                style={[styles.button, styles.danger]}
                onPress={() => {
                  void logout();
                  onClose();
                }}
              >
                <Text style={styles.buttonText}>
                  Sign Out
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.heading}>
                You&apos;re not signed in
              </Text>

              <Text style={styles.description}>
                Sign in to access your journal and saved restaurants.
              </Text>

              <Pressable
                style={[styles.button, styles.primary]}
                onPress={() => go('/login')}
              >
                <Text style={styles.buttonText}>
                  Sign In
                </Text>
              </Pressable>

              <Pressable
                style={[styles.button, styles.secondary]}
                onPress={() => go('/register')}
              >
                <Text style={styles.buttonText}>
                  Create Account
                </Text>
              </Pressable>
            </>
          )}

          <View style={styles.locationSection}>
            <Text style={styles.locationHeading}>
              Location Services
            </Text>

            <View style={styles.locationStatusRow}>
              <Text
                style={[
                  styles.locationIndicator,
                  locationStatus === 'enabled'
                    ? styles.locationEnabled
                    : styles.locationDisabled,
                ]}
              >
                {locationStatus === 'enabled' ? '●' : '○'}
              </Text>

              <Text style={styles.locationDescription}>
                {locationMessage}
              </Text>
            </View>

            {locationStatus === 'enabled' && (
              <Text style={styles.locationHelp}>
                Your device location is available for nearby restaurant searches.
              </Text>
            )}

            {showLocationButton && (
              <>
                <Text style={styles.locationHelp}>
                  {locationStatus === 'services-disabled'
                    ? 'Enable location services in your device settings.'
                    : 'Allow location access to discover restaurants near you.'}
                </Text>

                <Pressable
                  style={[
                    styles.button,
                    styles.secondary,
                    requestingLocation && styles.buttonDisabled,
                  ]}
                  onPress={() => void enableLocation()}
                  disabled={requestingLocation}
                  accessibilityRole="button"
                >
                  <Text style={styles.buttonText}>
                    {requestingLocation
                      ? 'Please wait...'
                      : locationButtonText}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
  },

  panel: {
    width: 270,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },

  close: {
    position: 'absolute',
    right: 8,
    top: 8,
    padding: 8,
    zIndex: 1,
  },

  closeText: {
    color: '#AAAAAA',
    fontSize: 16,
  },

  avatar: {
    color: '#FFFFFF',
    fontSize: 42,
    marginTop: 9,
  },

  heading: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 7,
    textAlign: 'center',
  },

  email: {
    color: '#DDDDDD',
    marginTop: 6,
    marginBottom: 15,
    textAlign: 'center',
  },

  description: {
    color: '#AAAAAA',
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    marginVertical: 13,
  },

  button: {
    width: '100%',
    borderRadius: 5,
    paddingVertical: 11,
    marginTop: 9,
    alignItems: 'center',
  },

  primary: {
    backgroundColor: '#5553D9',
  },

  secondary: {
    backgroundColor: '#292929',
    borderWidth: 1,
    borderColor: '#777777',
  },

  danger: {
    backgroundColor: '#C83232',
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  locationSection: {
    width: '100%',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#444444',
  },

  locationHeading: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },

  locationStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  locationIndicator: {
    fontSize: 19,
    fontWeight: '700',
  },

  locationEnabled: {
    color: '#22C55E',
  },

  locationDisabled: {
    color: '#EAB308',
  },

  locationDescription: {
    color: '#DDDDDD',
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },

  locationHelp: {
    color: '#AAAAAA',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
  },
});
