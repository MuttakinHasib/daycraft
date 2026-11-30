# Chrome controls and sheet CTAs are Liquid Glass buttons on every platform

Every button-like chrome control — icon buttons (×, ⋯, ‹ ›), text buttons (Today, Cancel), button groups, the ⋯ more-menu — and every sheet CTA ("Set time", "Continue") renders as a Liquid Glass button: the system's native glass on iOS 26+, the same look drawn from the glass recipe everywhere else. Chips, segmented controls and check rings stay flat. This extends [ADR-0009](0009-tab-bar-plus-beside-the-pill.md), which put the tab bar on glass.

## Context

The v3 design direction made Liquid Glass the material of the create system: every modal is a translucent panel with glass buttons (see the [reference README](../design/reference/README.md) and [flows.md](../design/reference/flows.md)). In the code only the tab bar (`GlassView` from `expo-glass-effect`) and a few iOS controls (`native-glass.ts`: ×, ⋯, ‹ ›, Today) used it; the design system said glass was "for the phone tab bar only", and Android fell back to flat `sunken` circles — the same button looked like a different product per platform. Liquid Glass is an Apple API: `expo-glass-effect` ships no Android code, and Android has no system glass material.

## Considered options

- **A (previous).** Native glass on iOS 26+ only; flat fallbacks elsewhere; glass documented as tab-bar-only.
- **B (chosen).** One rule on every platform: chrome controls and sheet CTAs are glass buttons — native where the platform provides glass, the drawn recipe where it does not.
- **C.** Glass on every interactive control, chips and segmented controls included. Rejected: the v3 canvas keeps those flat, and flat controls are what make the glass ones read as raised.

## Decision

B, scoped to chrome controls and sheet CTAs.

- **iOS 26+**: the system's native glass (`@expo/ui` glass button style / `glassEffect`), interactive — the system supplies the press morph. Below iOS 26 the system's `bordered` button takes over. Primary CTAs use the prominent glass, tinted `accent`.
- **Android** (revised 2026-12-01): the glass recipe drawn in React Native. Surfaces that float over other content (the tab bar, sheet and picker panels, menus, dialogs) lay the veil over a real background blur on Android 12+ (`expo-blur`'s `dimezisBlurViewSdk31Plus`). Android only blurs a view it is handed, so each layer is a `GlassTarget` (every screen, every tab, and the whole app) and a surface names the layer behind it; a surface never sits inside the layer it blurs. Without a layer to blur, or below Android 12, the surface turns solid. Buttons blur nothing: they are the veil and rim alone, and a primary button is solid `accent`. The rim is one border; its top takes the highlight in dark only.
- **Web**: the same recipe in CSS (`backdrop-filter`, rim, highlight).
- **Interaction without system glass**: the design system's press motion, scale 0.96 — no Material ripple, so the press feels the same on Android and web.

## Consequences

- The design system's "Glass is for the phone tab bar only" rule is replaced by the Liquid Glass controls section.
- `expo-blur`, already a dependency, supplies the Android blur for API 31+ (`blurMethod` with a `blurTarget`); no new dependency.
- The drawn variants read the recipe values (veil, blur, rim, highlight) from the `glass` token pack; native variants read none of them.
- Press feedback for glass buttons on platforms without system glass is scale 0.96, replacing the `active:opacity-70` the first iOS glass buttons used.
