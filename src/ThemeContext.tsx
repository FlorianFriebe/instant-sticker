/** ThemeProvider and useTheme(): the active colour palette (Hell, Dunkel or System) for all screens. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { WaStickerBridge } from './native/waSticker';
import { DarkColors, LightColors, type ThemeColors } from './theme';
import type { AppearanceMode } from './types';

export type { AppearanceMode };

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
  const [mode, setModeState] = useState<AppearanceMode>(initialMode);

  // Load the saved "Erscheinungsbild" once; outside Android this stays "system".
  useEffect(() => {
    WaStickerBridge.getAppearanceMode()
      .then(setModeState)
      .catch(() => {});
  }, []);

  const setMode = useCallback((next: AppearanceMode) => {
    setModeState(next);
    WaStickerBridge.setAppearanceMode(next).catch(() => {});
  }, []);
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  const value = useMemo<ThemeValue>(
    () => ({ colors: isDark ? DarkColors : LightColors, isDark, mode, setMode }),
    [isDark, mode, setMode],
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
