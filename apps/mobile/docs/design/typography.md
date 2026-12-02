# Typography

## Typeface

**Onest** only (design system v2, [ADR-0008](../../../../docs/adr/0008-visual-direction-clean.md)), from `@expo-google-fonts/onest`, embedded by the `expo-font` config plugin in `app.config.ts` (no runtime loading; Expo Go cannot show it, use a development build). Family names come from `fontFamilies` in `@daycraft/design-tokens`:

| Family name (native) | Class | Weight |
|---|---|---|
| `Onest-Regular` | `font-sans` | 400 |
| `Onest-Medium` | `font-sans-medium` | 500 |
| `Onest-SemiBold` | `font-sans-semibold` | 600 |
| `Onest-Bold` | `font-sans-bold` | 700 (embedded, not used by presets) |
| `Onest-ExtraBold` | `font-sans-extrabold` | 800 (embedded, not used by presets) |

React Native does not synthesize weights from one family. **Choose weight by family class, never `font-bold` / `fontWeight`.** RN `Text` has no font stack or fallback, so do not add fallbacks.

Use **tabular figures** for times, durations, counts and percentages: `fontVariant: ['tabular-nums']`, or a `tabular-nums` class if Uniwind supports it on your target (check). Timeline labels, toasts with times, rings and the focus clock all need it.

## Scale (design system v2)

Use a **`type-*` preset** wherever one exists. Presets bundle size, line height, letter-spacing and family, with px values so they land on RN `Text` directly. They are generated from `typeScale` in `@daycraft/design-tokens`; the table below explains use, the package holds the numbers.

| Preset | Size / line | Tracking | Family | Use |
|---|---|---|---|---|
| `type-display` | 30 / 33 | −0.9px | semibold | Screen titles: Inbox, More, Tasks… |
| `type-date` | 27 / 31 | −0.81px | semibold | Today's date header only |
| `type-title` | 24 / 28 | −0.6px | semibold | Secondary page titles (project detail), focus "Session complete" |
| `type-heading` | 20 / 25 | −0.3px | semibold | Sheet titles, editor/detail title, empty-state titles, Calendar header |
| `type-activity` | 16 / 21.6 | −0.16px | semibold | Activity titles, card titles, list primary text that needs emphasis |
| `type-body` | 15 / 22.5 | 0 | regular | Rows, inputs, buttons (semibold family), body copy |
| `type-body-sm` | 14 / 20 | 0 | regular | Subtitles, descriptions, notes, gap hints |
| `type-control` | 13 / 18 | 0 | medium | Chips, segmented controls |
| `type-meta` | 12.5 / 17 | 0 | regular | Time ranges, counts, secondary lines |
| `type-label` | 12 / 16 (code sets no line height yet) | +0.72px, UPPERCASE | semibold | Section labels (`SectionLabel`) |
| `type-micro` | 11 / 14 | 0 | medium | Timeline gutter, tab labels, habit names, weekday initials |
| `type-clock` | 56 / 60 | −1.7px | medium | Focus timer only |
| `type-wordmark` | 40 / 44 | −1.2px | semibold | The "daycraft" wordmark, as wide as the 200pt mark. The splash no longer shows it |

Thirteen sizes, nothing else. Mapping rules for anything not listed:

- 9.5–10.5: use micro.
- 12 (tags, pills, week-strip weekdays): use meta with `font-sans-semibold`.
- 13.5: use body-sm.
- 14.5: use body.
- 17–18: use activity or heading.
- 22–26: use heading or title.

The sizes are for screens 390 wide and up; narrower phones [scale them](../../../../docs/design/design-system.md#small-phones), never below 11. On screens 375 wide or less, `type-display`, `type-date` and `type-title` are 27, 24 and 22 ([compact phones](../../../../docs/design/design-system.md#compact-phones)).

## Weight

The `type-*` preset sets the weight. Nothing in the UI is bolder than 600.

- **600 (semibold):** display, date, title, heading, activity titles, section labels and the wordmark, through their presets. Button labels, tag text, selected segments and numerals in progress rings add `font-sans-semibold`.
- **500 (medium):** controls, micro and the focus clock.
- **400 (regular):** body, body-sm and meta.

Do not bold body text for emphasis; use `ink` versus `ink-muted` contrast instead.

## Color pairing

| Text role | Color |
|---|---|
| Primary | `text-ink` |
| Secondary (meta, subtitles) | `text-ink-muted` |
| Tertiary (hour labels, section labels, placeholders) | `text-ink-subtle` |
| Accent text (back links, year, gap durations, now label) | `text-accent-text` |
| On accent | `text-on-accent` |
| On hue | `text-on-hue` (white in both themes) |
| Sheet header band | Light: `text-ink` on the 40% tint. Dark: `text-on-hue` on the solid hue |
| Done | `text-ink-subtle` + `line-through` |

## Wrapping and truncation

- Activity titles on the timeline: one line, tail ellipsis (`numberOfLines={1}`).
- Card titles: wrap freely. Descriptions: wrap.
- Journal history excerpts: one line until expanded.
- Week-view block titles: clip.
- Never shrink text to fit (`adjustsFontSizeToFit`) except the focus clock if a locale needs it.
- Text follows Dynamic Type. A box that holds text takes a minimum height and vertical padding (`min-h-9 py-1.5`), never a fixed height, so it grows with the text.
- Chrome with a fixed width (tab labels, segments, the week strip, and the timeline gutter with its own lower cap) caps its text with `maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}` from `@/lib/scale` and truncates with `numberOfLines={1}`. Try wrapping or reflowing first; don't cap content.
- Large text must not overlap the timeline ring: the text column truncates; it does not grow under the ring.
