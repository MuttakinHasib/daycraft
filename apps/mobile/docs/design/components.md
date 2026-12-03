# Components

Primitives live in `src/components/` and are exported from `src/components/index.ts`. **Always look here first.** If a primitive almost fits, extend it with a prop. Never copy it into a feature folder.

Conventions for primitives:

- Named exports and a typed props interface (`interface ButtonProps`); variants and sizes are const objects plus union types (`ButtonVariant`, `ChipSize`).
- Each primitive owns all of its classes (there is no CSS component layer); conditional classes go through `cn` in object notation.
- Accessibility role, state and label on every pressable.
- iOS 26 draws a form sheet (the picker drawers) at about 96% of its size, so a 44pt control lands as about 42 on screen. In a drawer, give a React Native control 46pt of reach, with `hitSlop` where the visual must not change. `Chip` takes a `hitSlop` that replaces its size's own.

## Existing primitives

Specified once for both apps in the root [components](../../../../docs/design/components.md): `Button`, `Chip`, `Tag`, `Segmented`, `CheckRing`, `Capsule`, `SectionLabel`, `Toast`, `TabBar`, `GlassPanel` and `Icon`, plus the hue class maps in `hues.ts`. Mobile-only gaps still open:

- `Capsule`: drag and resize belong to the timeline feature, not this primitive.
- `Tag`: only the neutral and Now tones; the Event (hue-tinted) and Due tones are not built.

Sheets are not one primitive: routed sheets use Expo Router's modal presentations, and the shared sheet parts are listed [below](#shared-sheet-and-header-parts).

## Component notes and specs still to build

IconButton, TextButton and the tab bar are built; their mobile notes are here. For the rest, build a primitive in `src/components/` when the first screen needs it, not before.

### IconButton and TextButton (native)

Small controls are the platform's own buttons, so they look and press like the system's (added 2026-11-19):

- **IconButton** (×, ✓, ⋯, ‹ ›, + / −). On iOS 26 it is a plain SwiftUI button. Its label is the matching SF Symbol on a fixed-size circle of interactive glass, so SwiftUI takes the touch and the glass shows the press. Before iOS 26 it uses the `bordered` style. A 32pt button has a 44pt touch area. `menu` opens a native menu, with destructive items in their own group. iOS 26 morphs the button into the menu, and Android shows `PopoverMenu`. The task, habit and goal sheets use it for ⋯ and for × with unsaved changes, and Goal and Habit detail for their ⋯. `prominent` is the header's confirm check, `accent` glass with an `on-accent` symbol. `disabled` drops the accent and turns the symbol `ink-subtle`. Android draws the glass recipe (`DrawnGlass`, accent veil when prominent) holding the app's own icon. 32pt (`sm`) or 44pt (`lg`). An icon without an SF Symbol mapping falls back to the drawn button (`DrawnIconButton`), which web always uses. `solid` draws that button on iOS and Android too: use it on a card in a glass sheet (the habit sheet's stepper), where glass on glass doesn't show in dark.
- **TextButton** (Today): iOS glass capsule in Onest semibold 15; Android the drawn glass capsule; web the small `Chip`. In a `ButtonGroup` it stands as tall as the 44pt × beside it.
- **ButtonGroup** (Today ×, ‹ › ×): on iOS 26 the buttons are one connected piece of Liquid Glass (`GlassEffectContainer`, 2pt apart), as in the system's own sheet headers. The glass only draws; same-size React Native tap targets sit on top, because native taps inside a form sheet can fall through to the content below. Android and older iOS show the separate native buttons.
- The activity sheet's ⋯ opens a menu from a 44pt glass circle: the system menu on iOS, and on Android `PopoverMenu` (`popover-menu.android.tsx`), a glass card under the button drawn like the iOS one.
- **Dialogs** go through `showDialog()` (`dialog.ts`), never `Alert.alert`: the system alert on iOS, and on Android `DialogHost`, a glass card with capsule buttons (two side by side, more in a column).
- **Wheel** draws snap-scroll columns (`snap-wheel-column.tsx`) on both platforms. It replaces the native iOS picker wheel, whose system backdrop could not be styled to match the sheet (2026-12-03), so iOS and Android now look the same. The time drawer and the Reminder drawer don't use `Wheel`: both draw `time-wheels.tsx` (`TimeWheels`, and `ClockWheels` for one time) on iOS and Android. Their outer two rows fade out through a `@react-native-masked-view/masked-view` gradient mask over the wheel stage (`WheelStage`), not a painted color, so they dissolve into the picker sheet's glass veil; the middle row stays clear.
- **Android glass** (`GlassSurface`, `GlassTarget`; [ADR-0010](../../../../docs/adr/0010-liquid-glass-buttons-for-chrome.md)). Menus and dialogs use `glass.overlayVeilOpacity`; the month picker, with dimmed days on the glass, uses `glass.denseVeilOpacity`.
- **ScrollEdgeFade** (`scroll-edge-fade.tsx`). The task and goal sheets' header has no bar, line or grabber. It floats over the scroll with 44pt × and confirm circles, and content softens beneath it. At rest the effect ends at the header's bottom edge; over the first 24 of scroll it slides to reach 24 below. iOS stacks four `expo-blur` layers, each shorter and masked by its own top-down ramp (`@react-native-masked-view/masked-view`), so the blur grows toward the top, under a light `surface` ramp. Android draws a near-opaque `surface` ramp and no blur. Android and iOS before 26 are untested. Pulling the header down still dismisses the sheet.
- **SoftEdgeItem** (`soft-edge.tsx`). An item in a horizontal row turns soft in step with the scroll as it passes the compact page inset on either side, fully soft 24 further. It crossfades to a `SoftDisc`, a blurred circle drawn as radial gradients, at 0.8 opacity; the divider only dims. Nothing lies over the row, so the background shows no band or edge. React Native's `blur` filter is off on iOS, and a blur view tints its whole rectangle. The COLOR row uses it.
- **JellyPressable** (`jelly-pressable.tsx`). A button that moves like the system's interactive glass: it swells to `jellyScale` while held and wobbles back on the `jellyWide` and `jellyTall` springs. It stays still with Reduce Motion on. Plan's habit circles and the + Habit circle use it.
- **HorizontalScrollEdgeFade** (`scroll-edge-fade.tsx`). An eased fade into `surface` on a row's start or end edge, 32 wide, for a row on `surface`. It flattens out at the inner end, so no line shows where it starts. It has no blur, because a blur view tints its whole rectangle. It shows while the row can scroll that way, coming in over the first 24 of scroll. Plan's habit row uses both edges.
- `accessibilityLabel` is **required** for IconButton (TypeScript-enforced).

### TextField

- 48pt.
- Variants:
  - `sunken`: `bg-sunken`, `rounded-field`, px 16, for the editor's location field and step names;
  - `pill`: `bg-surface`, border `line`, `rounded-full`, with a trailing 36pt accent add button, for capture fields;
  - `underline`: transparent, 1.5pt bottom border, for title inputs in sheets.
- Placeholder color `ink-subtle` (`placeholderTextColorClassName`).
- Multiline variant: min height 88, 16 padding, `type-body`, line height 1.5.

### Card and ListGroup / ListRow

- **Card:** `bg-card rounded-card p-4`, no border.
- **ListGroup:** a `bg-card` card with no padding and `line` hairlines between its **ListRow**s (min 52, px 16, gap 12; leading 32pt hue tile or 18pt subtle icon; trailing value in `text-ink-muted` tabular; optional chevron).

### TabBar (pill + separate +)

- Built as a custom Expo Router `tabBar` ([ADR-0003](../../../../docs/adr/0003-custom-floating-pill-tab-bar.md), [ADR-0009](../../../../docs/adr/0009-tab-bar-plus-beside-the-pill.md)). On iOS 26+ the pill's background is Liquid Glass (`expo-glass-effect`, `colorScheme` from the app theme); elsewhere it is the frosted pill below.
- **Row:** 16 from each side and 24 above the bottom inset: the pill (`flex-1`), a 16 gap, then the + circle.
- **Pill:** h 60, p 5, frosted per the `glass` token's `tabBarVeil`: `expo-blur` (`systemUltraThinMaterial`) under `surface` 60% (light) or `elevated` 50% (dark), so the blur shows through, 1px hairline rim, brighter top highlight, two-layer shadow.
- **Fade:** a `canvas` gradient behind the bar, 128 plus the bottom inset, solid for its lower 30%, so content dissolves before it reaches the glass.
- **Tabs:** Plan · Habits · Goals · More, `flex-1`, 50 tall, 22pt icon over an 11pt semibold label, gap 3.
  - Icons: Plan `timeline`, Habits `flame`, Goals `target`, More `grid`.
  - Active: a quiet pill (`glass.selection`) that glides between tabs with `springs.snap`, and `text-ink` (`accessibilityState={{ selected: true }}`). Inactive: `text-ink-subtle`.
  - More carries the Inbox badge: 16pt `clay` pill, 10pt count in `on-hue`, 2pt `surface` ring, at the icon's top right. Its label reads "More, 4 in Inbox".
- **+:** a 56 circle, `bg-accent`, white 26pt plus (stroke 2.4), inset top highlight and a soft accent glow (`glass.plus`). It is the bar's only colored element. Its action and label follow the screen (New task / New habit / New goal / New routine); see [navigation](../product/navigation-and-modules.md#navigation-model).
- Hidden on Focus.

### ProgressRing

- Sizes:
  - 44 (`ProgressRing` in `features/plan/progress-ring.tsx`, for the Plan and Goals headers: 4 stroke on a `line-strong` track; number without "%" in 13 semibold; check icon at 100%; no progress arc at 0). The caller passes the accessibility label; Goals reads "N percent complete";
  - 52 (`GoalRing` on Goal detail: 4 stroke on a `sunken` track in the goal's color, with the percentage and "%" inside);
  - 72 (desktop daily progress);
  - 250 (focus: 10 stroke, hue color).
- Track `line-strong` or `sunken`, progress `accent` or hue, round caps, starting at 12 o'clock.
- Use `react-native-svg` only if it is already installed or approved. Otherwise raise it as a dependency decision.

### Goal progress bar

`GoalProgressBar` (`features/goals/goal-progress.tsx`) is 4pt tall and `rounded-full`, with a `sunken` track filled in the goal's color. It has the progressbar role and reads "N percent complete". Inside a card that is one button, the card's label carries the percentage instead. `useHueInks` (`hooks/use-hue-inks.ts`) gives the bar, ring and flag a 3:1 shade of the color on `card`, and the card's percentage a 4.5:1 one. Habits use the same hook for their rings, pending icons and filled bars; Plan's habit circle passes its own tinted background.

### Shared sheet and header parts

These are composed parts that one module built and another reuses, so each stays in the folder of the feature that built it first. Import it from there. [Project structure](../development/project-structure.md#target-structure-grow-into-it-do-not-scaffold-empty-folders) says why, and which shared code moves instead.

| Part | File (under `src/features/`) | Used by |
|---|---|---|
| `FormSheet`: the create/edit sheet host — native `formSheet` + `Stack.Title`/`Stack.Toolbar` on iOS (ADR-0012), the matching custom glass host on Android and fallback | `activity-sheet/form-sheet.*.tsx` | Task, habit and goal sheets |
| `buildSheetRouteOptions`: every sheet route's presentation options (platform × Liquid Glass × Reduce Motion), pure and unit-tested | `activity-sheet/sheet-route-options.ts` | The root layout |
| `IdentityRow` (a 56pt circle filled with the activity's color, its icon in `inkClassOn`, that opens the icon picker, beside a pill `card` title field; the caller sets the placeholder and, with `fieldLabel`, the field's name), `ColourRow` (a color wheel, a divider, the hues, in a scroll whose edge items turn soft), `ValueRow` (at accessibility text sizes the value moves under its label) | `activity-sheet/spine-*.tsx` | Task, habit and goal sheets |
| `ChecklistSection` (subtasks or milestones: round marks, inline titles, add row) and `NotesSection` | `activity-sheet/spine-checklist-notes.tsx` | Task and goal sheets |
| Date, color, icon and Repeat drawers, which answer through `pick-channel.ts` (the newest subscriber gets the result). `clearable` adds **Clear** to the date drawer; `requiresDay` takes **Never** off the Repeat drawer and holds its check while no day is selected. The drawer headers render native `Stack.Title` + `Stack.Toolbar` on iOS and the custom glass header on Android | `activity-sheet/` | Task and goal sheets; the habit sheet uses color, icon, Repeat and Reminder |
| `PickerFrame`: a picker route's panel — the native form sheet is the panel on iOS; on Android a bottom glass panel with a slide-down exit and no swipe-down (the pickers' wheels take every vertical drag) | `activity-sheet/picker-frame.tsx` | Every picker and the month picker |
| `DateHeader` and `WeekStrip` (`onBrowse` for paging, `onSelectDate` for a day tap, `hideDots` on Habits) | `plan/` | Plan, Habits and Goals headers |
| `RingArcs`: the track and arc that `ProgressRing`, `GoalRing` and a count habit's check ring draw (`strokeWidth` thins it) | `plan/progress-ring.tsx` | Plan, Habits and Goals headers, Goal detail, Habits rows and detail |
| `useKeyboardInset` | `activity-sheet/use-keyboard-inset.ts` | The Android `FormSheet` host, Goal detail |
| `DashedAddRow` | `goals/dashed-add-row.tsx` | New goal and New habit on their tabs, Add milestone on Goal detail |

### EmptyState

- Optional illustration (max 120×96, drawn with tokens: sunken shapes, line-strong strokes, one accent element).
- Title in `type-heading`, one `type-body-sm` muted sentence.
- Optional chip action.
- Centered, 60 from the top of the content area.
- Examples: "Inbox zero", "A blank canvas", "Nothing here".

### Avatar / IconTile / HueDot

- **IconTile:** 32 (`rounded-tile` 10–12) or 40 (`rounded-tile` 12), hue background, white icon.
- **HueDot:** 5–7pt circle; in rows, a 1.5pt halo in the background color.

## States every interactive component needs

| State                     | Treatment                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Pressed                   | `active:` scale 0.96 or opacity 0.9 (primary button 0.98)                                                      |
| Selected / pressed toggle | `data-[pressed=true]` / `data-[checked=true]` styles + `accessibilityState`                                    |
| Disabled                  | `opacity-50`, no press feedback, `accessibilityState={{ disabled: true }}`                                     |
| Loading                   | Keep the size; replace the label with a small `ActivityIndicator` in the label color; disable presses          |
| Focus (keyboard/web)      | Platform focus ring; web 2pt accent outline, offset 2                                                          |
| Error                     | Field: border `danger`, message `type-meta` `text-danger` below. Screen: EmptyState-style message + Retry chip |

## Loading and errors (screens)

- **Loading:** the prototype has no network. In production, show skeletons that mirror the real layout:
  - `bg-sunken` blocks with the real radii (capsule-shaped rows on the timeline).
  - No spinners in the middle of empty screens.
- **Errors:** inline, near what failed, with a Retry chip. Never a blocking alert for recoverable errors. Validation errors use the toast copy ("Give it a name first") and keep the sheet open.

## Dialogs, dropdowns and menus

- The prototype uses **sheets** and **segmented controls** instead of dropdowns and dialogs. Keep it that way.
- For a choice among ≤ 6 options, use a segmented control or chips. For more, open a sheet with a list.
- System alerts only for irreversible, multi-item destruction (for example "Delete project and its 8 tasks").
- Context menus (long-press) are **Proposed**, not in the prototype.
