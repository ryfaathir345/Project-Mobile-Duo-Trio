import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { getStorageItem, setStorageItem } from '@/lib/storage';
import type { ThemePreference } from '@/types/marketplace';

const THEME_STORAGE_KEY = 'app_theme_preference';

export interface AppPalette {
  mode: 'light' | 'dark';
  canvas: string;
  surface: string;
  surfaceSubtle: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  borderProminent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  brand: string;
  brandSecondary: string;
  brandSubtle: string;
  brandBorder: string;
  accentAmber: string;
  accentAmberBg: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  success: string;
  successBg: string;
  successBorder: string;
  info: string;
  infoBg: string;
  infoBorder: string;
  overlay: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

export const LIGHT_PALETTE: AppPalette = {
  mode: 'light',
  canvas: '#faf9f7',
  surface: '#ffffff',
  surfaceSubtle: '#f4f1ec',
  surfaceElevated: '#ffffff',
  border: '#e6e0d6',
  borderSubtle: '#f0ebe3',
  borderProminent: '#d4cabd',
  textPrimary: '#1f1a16',
  textSecondary: '#665e56',
  textMuted: '#8f867c',
  textInverse: '#ffffff',
  brand: '#7c2d12', // Warm roasted terracotta-espresso
  brandSecondary: '#9a3412',
  brandSubtle: '#fef3eb',
  brandBorder: '#f6d2b8',
  accentAmber: '#b45309',
  accentAmberBg: '#fef3c7',
  danger: '#b91c1c',
  dangerBg: '#fef2f2',
  dangerBorder: '#fecaca',
  success: '#15803d',
  successBg: '#f0fdf4',
  successBorder: '#bbf7d0',
  info: '#1d4ed8',
  infoBg: '#eff6ff',
  infoBorder: '#bfdbfe',
  overlay: 'rgba(20, 16, 13, 0.55)',
  tabBarBg: '#ffffff',
  tabBarBorder: '#e6e0d6',
  tabActive: '#7c2d12',
  tabInactive: '#8f867c',
};

export const DARK_PALETTE: AppPalette = {
  mode: 'dark',
  canvas: '#12100e',
  surface: '#1c1916',
  surfaceSubtle: '#26221e',
  surfaceElevated: '#2c2722',
  border: '#342e28',
  borderSubtle: '#29241f',
  borderProminent: '#4a4138',
  textPrimary: '#f5f1eb',
  textSecondary: '#b8afa4',
  textMuted: '#8b8278',
  textInverse: '#12100e',
  brand: '#ea580c',
  brandSecondary: '#fb923c',
  brandSubtle: '#2f1e14',
  brandBorder: '#5a321b',
  accentAmber: '#f59e0b',
  accentAmberBg: '#32250e',
  danger: '#f87171',
  dangerBg: '#331717',
  dangerBorder: '#5c2626',
  success: '#4ade80',
  successBg: '#12291b',
  successBorder: '#1f4d31',
  info: '#60a5fa',
  infoBg: '#132238',
  infoBorder: '#1e3a5f',
  overlay: 'rgba(0, 0, 0, 0.72)',
  tabBarBg: '#181512',
  tabBarBorder: '#2e2923',
  tabActive: '#fb923c',
  tabInactive: '#8b8278',
};

interface ThemeContextValue {
  preference: ThemePreference;
  isDark: boolean;
  colors: AppPalette;
  setPreference: (pref: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    void getStorageItem(THEME_STORAGE_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setPreferenceState(stored);
      }
    });
  }, []);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    void setStorageItem(THEME_STORAGE_KEY, pref);
  }, []);

  const isDark =
    preference === 'dark' || (preference === 'system' && systemScheme === 'dark');

  const colors = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, isDark, colors, setPreference }),
    [preference, isDark, colors, setPreference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }
  return ctx;
}
