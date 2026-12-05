/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */


import {
  createContext,
  useContext,
  type ReactNode,
} from 'react';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type ColorScheme = 'light' | 'dark';

const ThemeOverrideContext =
  createContext<ColorScheme | null>(null);


export function AppThemeOverride({
  scheme,
  children,
}: {
  scheme: ColorScheme;
  children: ReactNode;
}) {
  return (
    <ThemeOverrideContext.Provider value={scheme}>
      {children}
    </ThemeOverrideContext.Provider>
  );
}

export function useTheme() {
  const systemScheme = useColorScheme();

  const override = useContext(ThemeOverrideContext);

  const theme = override ?? systemScheme ?? 'light';

  return Colors[theme];
}
