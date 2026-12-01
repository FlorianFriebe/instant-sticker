import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { DarkColors, LightColors, type ThemeColors } from './theme';

/** "Erscheinungsbild" setting: follow the system or force light/dark. */
export type AppearanceMode = 'system' | 'light' | 'dark';

export interface ThemeValue {
  colors: ThemeColors;
  isDark: boolean;
  mode: AppearanceMode;
  setMode: (mode: AppearanceMode) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

interface ThemeProviderProps {
  initialMode?: AppearanceMode;
  children: React.ReactNode;
}

export function ThemeProvider({ initialMode = 'system', children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<AppearanceMode>(initialMode);
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  const value = useMemo<ThemeValue>(
    () => ({ colors: isDark ? DarkColors : LightColors, isDark, mode, setMode }),
    [isDark, mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Active palette and appearance mode. Must be used below `ThemeProvider`. */
export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme() must be used inside <ThemeProvider>');
  }
  return value;
}
