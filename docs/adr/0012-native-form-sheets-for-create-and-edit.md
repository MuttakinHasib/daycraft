# The create and edit sheets are native form sheets on iOS

The Activity sheet, Habit sheet and Goal sheet — the create and edit flows over Plan, Habits and Goals — present as the system's form sheet on iOS: UIKit slides them, sizes them to their content, dismisses them interactively and raises them above the keyboard. Android keeps the sheet the app draws itself. This extends [ADR-0010](0010-liquid-glass-buttons-for-chrome.md), which kept the sheets' chrome on Liquid Glass; the sheets' panel itself now comes from the system, under the same translucent `surface` veil the drawn panel used.

## Context

The sheets were drawn entirely by app code on a transparent modal route: the slide, the pull-to-dismiss, the expand-to-full-height and the keyboard dance all ran through JavaScript and the UI thread. A performance audit (2026-12-02, dev build on the simulator, frame-pacing probe) measured every open freezing the JS thread 92–151ms and the UI thread 85–100ms even after the render-scope optimizations — the cost is structural, because the app was re-implementing what the operating system already ships. The same work also stood between the sheets and the system's sheet material, so their Liquid Glass was hand-drawn.

## Considered options

- **A.** Keep optimizing the custom host. One round of fixes (memoized section content, a throttled scroll bridge, a no-op guard on keyboard changes) cut the freeze roughly in half, but the animation and dismissal stayed on the app's threads, and every behavior added later (interactive dismissal from anywhere, detents, the system material) would have been more app-drawn code.
- **B (chosen).** Native form sheets on iOS behind the sheet host contract; the custom host stays for Android.
- **C.** Native form sheets on both platforms. Rejected: the Android system form sheet takes the vertical drags the time and repeat wheels need, and Android's scrim tap, header drag and expand feel are established product behavior.

## Decision

B, scoped to the four create and edit entries (`activity/new`, `activity/[id]`, `habit/new`, `goal/new`) on iOS.

- The sheet host contract (title, more menu, confirm, dirty, discard question, leaving, sections as children) is shared; each platform file implements it once, and the three sheets' call sites are unchanged.
- Presentation: content-fitted detents that follow the measured content, expressed against the same base the system resolves detent fractions with (the screen minus its top inset) and capped at three quarters of that base, so a long sheet keeps something to scroll — expanding to full at the content's bottom edge and collapsing at its top; content that fills the screen opens full with nothing to expand. Grabber hidden, and the panel backed by the system material under the translucent `surface` veil.
- Unsaved changes ride the native path: the same `usePreventRemove` guard now blocks the system's swipe, and the attempted dismissal routes back into the existing discard question. Keep editing costs no animation (the sheet never moved).
- The keyboard rises the sheet natively at its fitted height; the app-side keyboard content inset is dropped and the field reveal stays for scrollable content.
- UX deltas accepted: tapping the dimmed screen no longer closes these sheets on iOS, full-height-on-keyboard is gone (the sheet rises at its fitted height instead), pull-the-header-up expand is replaced by scroll-to-expand, and there is no grabber — the header stays the handle, as on every picker.
- Android keeps today's sheet unchanged: scrim tap, header drag, drawn glass panel, height animation, ease-back cancel.

## Consequences

- Measured after the move (same probe): every open after the first and every close run at ~17ms maximum UI gap; the audit's per-open freeze is gone. The first open after launch carries a one-time presentation cost (~320–455ms in the dev build) — the remaining candidate for follow-up work.
- The hand-drawn panel, scrim, slide, drag, and height animation leave the iOS host; the scroll edge fade and header stay.
- The system's Reduce Motion handling replaces the app's fade branch on iOS; Android keeps its own.
- Tapping outside no longer closes these sheets on iOS — accepted loss, matching the pickers and every system sheet.
- The scroll-edge expand gesture and a handful of flows (saving, editing existing entries, reminders, dark mode) could not be driven by the automation used; they are flagged for a human pass in the tracker before this ships.
