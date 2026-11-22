'use client';

import { useSyncExternalStore } from 'react';

const storageKey = 'traveli-home-theme';
const themeChange = 'traveli-home-theme-change';
let sessionTheme: boolean | undefined;

function isDark() {
  try {
    return sessionTheme ?? (localStorage.getItem(storageKey) === 'dark');
  } catch {
    return sessionTheme ?? false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(themeChange, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(themeChange, onChange);
  };
}

export function toggleTheme() {
  const dark = !isDark();
  try {
    localStorage.setItem(storageKey, dark ? 'dark' : 'light');
    sessionTheme = undefined;
  } catch {
    sessionTheme = dark;
  }
  window.dispatchEvent(new Event(themeChange));
}

export function useHomeDark() {
  return useSyncExternalStore(subscribe, isDark, () => false);
}
