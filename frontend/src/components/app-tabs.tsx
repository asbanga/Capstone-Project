
import React, { forwardRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// CHANGED: Use Expo Router's dedicated custom tabs.
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
} from 'expo-router/ui';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_BACKGROUND = '#171717';
const TAB_BORDER = '#777777';
const ACTIVE_COLOR = '#42baff';
const INACTIVE_COLOR = '#bcbcbc';

// NEW: Custom button receives its selected state
// automatically from Expo Router.
type TabButtonProps = TabTriggerSlotProps & {
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
};

const TabButton = forwardRef<View, TabButtonProps>(
  (
    {
      label,
      activeIcon,
      inactiveIcon,
      isFocused,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const color = isFocused
      ? ACTIVE_COLOR
      : INACTIVE_COLOR;

    return (
      <Pressable
        {...props}
        ref={ref}
        style={styles.tabButton}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
      >
        <Ionicons
          name={isFocused ? activeIcon : inactiveIcon}
          size={23}
          color={color}
        />

        <Text style={[styles.tabLabel, { color }]}>
          {label}
        </Text>
      </Pressable>
    );
  }
);

TabButton.displayName = 'TabButton';

export default function AppTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs>
      {/* CHANGED: Render the active Map or Journal page. */}
      <TabSlot />

      {/* CHANGED: Floating, centered tab navigation. */}
      <TabList
        style={[
          styles.floatingBar,
          { bottom: insets.bottom + 12 },
        ]}
      >
        <TabTrigger name="map" href="/" asChild>
          <TabButton
            label="Map"
            activeIcon="map"
            inactiveIcon="map-outline"
          />
        </TabTrigger>

        <TabTrigger name="journal" href="/journal" asChild>
          <TabButton
            label="Journal"
            activeIcon="book"
            inactiveIcon="book-outline"
          />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  floatingBar: {
    position: 'absolute',

    // CHANGED: Center within the parent layout.
    alignSelf: 'center',

    width: 220,
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',

    backgroundColor: TAB_BACKGROUND,
    borderColor: TAB_BORDER,
    borderWidth: 1,
    borderRadius: 33,

    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },

  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },

  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
