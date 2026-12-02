import { isThemePreference, ThemePreference } from "@daycraft/domain";

/** Cookie holding the device's theme preference (decision W2). Read before first paint. */
const THEME_COOKIE = "daycraft-theme";
const THEME_COOKIE_RE = /(?:^|; )daycraft-theme=([^;]*)/;
const THEME_CHANGE_EVENT = "daycraft-theme-change";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// Cached so `useSyncExternalStore`'s snapshot reads are O(1): `document.cookie` is a synchronous
// cookie-jar read, and React compares snapshots on every render.
let cached: ThemePreference | null = null;

export function readThemePreference(): ThemePreference {
  if (cached !== null) return cached;
  const match = document.cookie.match(THEME_COOKIE_RE);
  const value = match?.[1];
  cached = isThemePreference(value) ? value : ThemePreference.SYSTEM;
  return cached;
}

export function writeThemePreference(preference: ThemePreference): void {
  cached = preference;
  document.cookie = `${THEME_COOKIE}=${preference}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function subscribeToThemePreference(onChange: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, onChange);
}

/**
 * Sets the `dark` class before first paint and follows the OS while the preference is System.
 * Mirrors resolveColorScheme from @daycraft/domain, because it runs before React loads.
 */
export const themeScript = `(() => {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    const match = document.cookie.match(/(?:^|; )${THEME_COOKIE}=(system|light|dark)/);
    const preference = match ? match[1] : "system";
    const dark = preference === "dark" || (preference === "system" && media.matches);
    document.documentElement.classList.toggle("dark", dark);
  };
  apply();
  media.addEventListener("change", apply);
  window.addEventListener("${THEME_CHANGE_EVENT}", apply);
})();`;
