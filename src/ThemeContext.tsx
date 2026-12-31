/** ThemeProvider and useTheme(): the active colour palette (Hell, Dunkel or System, in the chosen colour) for all screens. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { WaStickerBridge } from './native/waSticker';
import { Brand, DEFAULT_COLOR_WAY, paletteFor, parseColorWay, type ColorWay, type ThemeColors } from './theme';
import type { AppearanceMode } from './types';

export type { AppearanceMode };

/** Saved like the other app values; travels with a backup (BackupSettings.kt). */
export const COLOR_WAY_KEY = 'colorWay';

/** The app shows itself at the latest after this time, even if the phone does not answer. */
const LOAD_LIMIT_MS = 400;

export interface ThemeValue {
  colors: ThemeColors;
  isDark: boolean;
  /** The coloured header of the main tabs is dark in the light theme: the status bar above it needs light symbols. */
  darkHeader: boolean;
  mode: AppearanceMode;
  setMode: (mode: AppearanceMode) => void;
  colorWay: ColorWay;
  setColorWay: (way: ColorWay) => void;
  /** Reads both saved choices again (after a restored backup). */
  reload: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);
/** On its own, so that only the root redraws when the choices are read. */
const ThemeLoadedContext = createContext(false);

interface ThemeProviderProps {
  initialMode?: AppearanceMode;
  children: React.ReactNode;
}

export function ThemeProvider({ initialMode = 'system', children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<AppearanceMode>(initialMode);
  const [colorWay, setColorWayState] = useState<ColorWay>(DEFAULT_COLOR_WAY);
  const [loaded, setLoaded] = useState(false);

  // Outside Android this stays "system" and orange.
  const reload = useCallback(() => {
    const savedMode = WaStickerBridge.getAppearanceMode().then(setModeState);
    const savedWay = WaStickerBridge.getAppValue(COLOR_WAY_KEY).then((saved) => setColorWayState(parseColorWay(saved)));
    void Promise.allSettled([savedMode, savedWay]).then(() => setLoaded(true));
  }, []);
  useEffect(() => {
    reload();
    const limit = setTimeout(() => setLoaded(true), LOAD_LIMIT_MS);
    return () => clearTimeout(limit);
  }, [reload]);

  const setMode = useCallback((next: AppearanceMode) => {
    setModeState(next);
    WaStickerBridge.setAppearanceMode(next).catch(() => {});
  }, []);
  const setColorWay = useCallback((next: ColorWay) => {
    setColorWayState(next);
    WaStickerBridge.setAppValue(COLOR_WAY_KEY, next).catch(() => {});
  }, []);
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  const value = useMemo<ThemeValue>(() => {
    const colors = paletteFor(colorWay, isDark);
    return {
      colors,
      isDark,
      darkHeader: !isDark && colors.headerText === Brand.white,
      mode,
      setMode,
      colorWay,
      setColorWay,
      reload,
    };
  }, [isDark, mode, setMode, colorWay, setColorWay, reload]);

  return (
    <ThemeContext.Provider value={value}>
      <ThemeLoadedContext.Provider value={loaded}>{children}</ThemeLoadedContext.Provider>
    </ThemeContext.Provider>
  );
}

/** Active palette and appearance mode. Must be used below `ThemeProvider`. */
export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme() must be used inside <ThemeProvider>');
  }
  return value;
}

/** False until the saved choices are known; the app stays unseen so it never flashes in the wrong colour. */
export function useThemeLoaded(): boolean {
  return useContext(ThemeLoadedContext);
}
