import { useSyncExternalStore, type ComponentRef } from 'react';
import type { View } from 'react-native';

/** The native view a blur reads from. */
export type GlassTargetView = ComponentRef<typeof View>;

// Android blurs a view it is handed, not whatever happens to be behind a surface. Each layer of the app registers
// here under a key, and a glass surface names the layer behind it. A surface must never sit inside that layer.
const targets = new Map<string, GlassTargetView>();
const listeners = new Set<() => void>();

/** The whole app, behind the menus and dialogs. */
export const APP_GLASS_TARGET = 'app';

export function setGlassTarget(key: string, view: GlassTargetView | null) {
  if (view) targets.set(key, view);
  else targets.delete(key);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The layer registered under `key`, or null while it isn't on screen. */
export function useGlassTargetView(key: string | undefined): GlassTargetView | null {
  return useSyncExternalStore(subscribe, () => (key ? (targets.get(key) ?? null) : null));
}
