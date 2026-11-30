import { Storage } from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

// Device-only, like the theme preference: onboarding shows once per device (onboarding doc).
const HAS_ONBOARDED_KEY = 'hasOnboarded';

type Listener = () => void;

const listeners = new Set<Listener>();

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hasOnboarded(): boolean {
  return Storage.getItemSync(HAS_ONBOARDED_KEY) === 'true';
}

export function markOnboarded() {
  Storage.setItemSync(HAS_ONBOARDED_KEY, 'true');
  listeners.forEach((listener) => listener());
}

/**
 * `hasOnboarded` for a screen that is already mounted, as Plan is under onboarding. A screen must not call
 * `hasOnboarded` while rendering: the React Compiler keeps the first answer for as long as the screen is mounted.
 */
export function useHasOnboarded(): boolean {
  return useSyncExternalStore(subscribe, hasOnboarded);
}
