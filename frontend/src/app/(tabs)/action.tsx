import { Link } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { ThemedText } from '@/components/themed-text';

export default function ActionScreen() {
  return (
    <PlaceholderScreen title="Action">
      <ThemedText type="default">
        Coming Soon!
      </ThemedText>
    </PlaceholderScreen>
  );
}
