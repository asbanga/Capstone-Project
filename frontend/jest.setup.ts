// Global test mocks. Keep this small: only libraries that can't run in Jest at all.
// Mock our own wrappers (@/utils/location, @/utils/storage) per test instead of
// mocking expo-location or expo-secure-store here.

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

// react-native-maps has no Jest mock of its own. Render plain Views so tests can
// still find the map and markers by testID.
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockMapView = (props: object) =>
    React.createElement(View, { testID: 'map-view', ...props });
  const MockMarker = (props: object) =>
    React.createElement(View, { testID: 'map-marker', ...props });
  return { __esModule: true, default: MockMapView, Marker: MockMarker };
});
