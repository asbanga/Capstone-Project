import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { message: string | null };

export function FormError({ message }: Props) {
  const theme = useTheme();
  if (!message) return null;

  return (
    <View accessibilityRole="alert" style={[styles.box, { borderColor: theme.danger }]}>
      <ThemedText type="small" themeColor="danger">{message}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 10, padding: Spacing.three },
});
