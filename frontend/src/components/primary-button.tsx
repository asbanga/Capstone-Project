/**
 * Primary Button
 *
 * Reusable, theme-aware button for primary application actions.
 *
 * Supports disabled and loading states, displays a progress indicator
 * during operations, and provides accessibility status information.
 * Colors are supplied by the application's theme.
 */

import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = { title: string; onPress: () => void; isLoading?: boolean; disabled?: boolean };

export function PrimaryButton({ title, onPress, isLoading = false, disabled = false }: Props) {
  const theme = useTheme();
  const inactive = disabled || isLoading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: isLoading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.primary, opacity: inactive ? 0.6 : pressed ? 0.85 : 1 },
      ]}>
      {isLoading
        ? <ActivityIndicator color={theme.onPrimary} />
        : <ThemedText style={{ color: theme.onPrimary }}>{title}</ThemedText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
