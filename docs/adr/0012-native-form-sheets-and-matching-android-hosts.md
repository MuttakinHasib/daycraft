# Native form sheets with native toolbars on iOS, matching custom hosts on Android

The Activity sheet (new/edit), Habit sheet and Goal sheet present as native Expo Router `formSheet` routes on iOS, with the real UIKit navigation bar (`Stack.Title`, `Stack.Toolbar`) and the system's Liquid Glass material; Android keeps a custom host on a `transparentModal` route that matches the iOS look and behavior. All sheet route presentation options come from one pure builder (`buildSheetRouteOptions`) shared by both platforms. Supersedes the 2026-11-29 note in `apps/mobile/docs/product/interaction-patterns.md` that kept the sheets on the custom `SpineSheet`.

## Context

The sheets ran on a custom JavaScript wrapper (`SpineSheet`): the slide animation, drag-to-dismiss, height animation, keyboard avoidance and header scroll blur were all re-implemented in app code inside a transparent modal route. The five standard pickers (`Time`, `Repeat`, `Colour`, `Icon`, `Reminder`) already used native `formSheet`s on iOS but drew custom React headers, and Android's picker frame lacked swipe-down dismissal and a slide-down exit. `react-native-screens` 4.30.1 supports everything the native path needs, verified in its source: on iOS, `headerShown: true` on a `formSheet` mounts an inner `UINavigationController`, so `Stack.Toolbar` and `scrollEdgeEffects` (iOS 26+) work natively inside the sheet, and `RNSScreenContentWrapper` walks past that controller so `'fitToContents'` sizes to the content. On Android, `ScreenStackFragment.kt` omits `AppBarLayout` for `formSheet` and `SheetDelegate.kt` hardcodes `BottomSheetBehavior.isDraggable = true`, which intercepts vertical drags the wheels need.

Earlier real-device testing also showed that updating `sheetAllowedDetents` dynamically via `navigation.setOptions` caused ghost panels, empty voids and swipe-dismissal freezes combined with the keyboard, and that a partial-height presenting sheet always collapses behind a second `formSheet` — UIKit's `UISheetPresentationController` has no public opt-out for that collapse.

## Considered options

- **A (previous).** Keep `SpineSheet` on both platforms. Rejected: opening and dismissing feel less fluid than system sheets, iOS 26's native Liquid Glass material and scroll-edge blur are bypassed, and custom chrome stays where the platform provides it out of the box.
- **B (chosen).** Native `formSheet` + native header on iOS; one platform-agnostic `FormSheet` host contract with a matching custom host on Android. `SpineSheet` is deleted once all three sheets migrate.
- **C.** `@expo/ui` BottomSheet or a Zustand sheet store. Rejected earlier by real testing (date picker and discard prompt failures) and by spec scope.

## Decision

- **Route presentation** comes from `buildSheetRouteOptions` (`sheet-route-options.ts`), pure and unit-tested:
  - **iOS create/edit sheets** (`activity/new`, `activity/[id]`, `habit/new`, `goal/new`): `formSheet`, `sheetAllowedDetents: [1.0]` (full sheet detent), no grabber, static `headerShown: true`, `headerTransparent: true`, `headerShadowVisible: false`, top `scrollEdgeEffects: 'soft'` on iOS 26+ (`headerBlurEffect: 'systemChromeMaterial'` below 26), frosted Liquid Glass content background on iOS 26+ (`withOpacity(surface, glass.veil[scheme].opacity)`; opaque semantic `surface` below 26).
  - **iOS pickers** (`pick-time`, `pick-repeat`, `pick-colour`, `pick-icon`, `pick-reminder`): the same native header options at `'fitToContents'`, over `elevated` glass. `Date` and `MonthPicker`: `'fitToContents'` with `headerShown: false` (their custom month-year header stays).
  - **Android**: every sheet category is a `transparentModal` with `headerShown: false` and `animation: 'none'` under Reduce Motion, `'fade'` otherwise.
- **Why the create/edit detent is `[1.0]`:** a full-height presenting sheet stays visible and unshrunk behind a stacked `fitToContents` picker `formSheet` — the same stacking Apple's Calendar and Reminders use. A partial-height presenting sheet is always collapsed by UIKit. The create/edit sheet keeps `[1.0]` so every picker stacks natively over it without shrinking the parent.
- **`headerShown` is static** in the root `_layout.tsx` screen options; toggling it on a mounted modal remounts the screen and wipes local state (`react-native-screens` warns about this explicitly).
- **No dynamic detents.** `'fitToContents'` and `[1.0]` only; dynamic numeric detent updates are excluded because of the ghost-panel/void/freeze failures above.
- **`unstable_settings.anchor: '(tabs)'`** on the root layout stops Expo Router rendering a modal-first route as a card when deep-linked.
- **iOS host** (`form-sheet.ios.tsx`): `ScrollView` with `contentInsetAdjustmentBehavior="never"` and `useHeaderHeight()` top padding (KitKit lays out the screen under the bar; the wrapper measures past the inner `UINavigationController`, so `'automatic'` inset and `fitToContents` disagree), `Stack.Title` + `Stack.Toolbar` for × / ⋯ / ✓ (native menus: dirty × becomes a discard menu, edit ⋯ offers Duplicate disabled under "Save changes to duplicate" with an `inline`-separated destructive Delete), `usePreventRemove` for the unsaved-changes guard.
- **Android host** (`form-sheet.tsx`, the shared fallback): the `GlassPanel` + `ScrollEdgeFade` + floating header architecture on `transparentModal`, content-fitting height (no pull-up detent; the keyboard still raises it), header pull-down dismissal through the discard guard, `useKeyboardInset` avoidance.
- **Pickers** (`drawer.ios.tsx` / `drawer.tsx` / `picker-frame.tsx`): iOS renders the same `Stack.Title` + `Stack.Toolbar` header inside the native `formSheet`; Android's `PickerFrame` is a bottom panel with header-scoped swipe-down, spring slide-down + scrim-fade exit, and unobstructed wheels. The `#HEX` readout moved beside the colour preview circle on both platforms so the native title bar stays uncluttered.

## Consequences

- `SpineSheet`, its pull-up detent and the sheet-store tests are gone; the mobile suite runs clean and `buildSheetRouteOptions` is unit-tested for platform × OS capability × Reduce Motion combinations.
- The frosted Liquid Glass veil (`glass.veil`) on iOS 26+ keeps cards legible over the timeline while retaining the material; below iOS 26 the semantic surfaces are opaque.
- The root layout's `createSheet` local is gone; every sheet route reads from the builder.
- Everything that depends on iOS 26 keeps a fallback path (semantic surfaces, drawn glass); `scrollEdgeEffects` and `headerBlurEffect` are mutually exclusive by test.
- Android's visual parity is by the shared host contracts and type-level checks; emulator verification was not available in this environment and is listed as not-run in the spec's ticket 06.
