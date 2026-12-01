# Spacing and layout

## Spacing scale

Tailwind's default 4pt base (`--spacing: 0.25rem`, rem = 16). Use only these steps:

| Step | pt | Typical use |
|---|---:|---|
| `1` | 4 | Icon-to-text in tags, tiny nudges |
| `2` | 8 | Gaps inside chips and rows, meta row margin |
| `3` | 12 | Gap between cards, row-to-row minimum on the timeline, related elements |
| `4` | 16 | Card padding, standard gap, sheet section gaps (small) |
| `5` | 20 | Gaps and padding inside content. For the side inset of a screen or sheet use `px-page` |
| `6` | 24 | Section spacing, screen top inset, sheet body gaps |
| `8` | 32 | **Page padding (desktop)**, sheet footer bottom |
| `10` | 40 | Large layout spacing |
| `12` | 48 | Major separation |

No other values in feature code (no 6, 10, 14, 18, 22…). Two exceptions:

- Values inside primitives that the design system fixes (for example segmented padding 3, tag gap 4). They stay inside the primitive.
- Timeline geometry computed by the layout function.

## Screen layout (phone)

| Region | Rule |
|---|---|
| Horizontal page padding | `px-page` on every screen and sheet: 20, or 16 on screens 375 wide or less ([compact phones](../../../../docs/design/design-system.md#compact-phones)). The Plan timeline keeps its own fixed positions |
| Top of a tab root (Plan, Habits, Goals, More) | content starts 8 below the top inset; the top inset (`useTopInset`) is the safe area less 8, the spare space under the status bar. Onboarding and the design-system page start at the same inset |
| Sub-screen back row | 16 top, 14 side (the back chevron's own inset makes the text align with the 20 grid), height 40; title follows 4 below |
| Screen title to subtitle | 4 |
| Subtitle to first content | 8 |
| Section label | 24 above its group, 8 below |
| Between cards | 12 |
| Card padding | 16 (list-style cards with a leading ring: 12 vertical, 16 sides) |
| Scroll content bottom | 120 on tab screens (`pb-30`): the bar's 24 offset + 60 pill + 36 breathing room, measured from the screen's bottom edge like the bar itself. |
| Floating tab bar | 16 from each side, 24 from the screen's bottom edge (the home indicator sits under the bar, as with iOS 26's floating bars; not 24 above the safe area). The 60 pill holds the four tabs; the 56 + circle sits 16 to its right |
| + button | 56, to the right of the pill with a 16 gap, in the tab bar's row |
| Toast | 40 tall, 104 from the bottom (16 above the tab bar), max width = screen − 40 |

Use `react-native-safe-area-context`. Uniwind receives insets through `Uniwind.updateInsets` in `_layout.tsx`, so check the Uniwind docs for the safe-area utilities before hand-adding insets.

## Sheets

| Part | Spec |
|---|---|
| Corner radius | 30 top |
| Header (plain) | 20 top, 20 sides, 8 bottom; title `type-heading` + 40pt close |
| Header (hue band) | 16 top, 20 sides, 24 bottom; 40pt translucent buttons; 56pt icon circle (detail: 56×72 capsule); title input `type-heading` in white |
| Body | 20 sides; 16–20 top; section gap 24 (editor) or 16 (detail) |
| Footer | 12 top, 20 sides, 32 bottom; hairline top border; delete icon button 52 + primary button |
| Height | editor ≈ 94% of the screen (792 on 844); routine 700; detail/month: content height, max ≈ 95%. The task, habit and goal sheets: content height up to 94% ([interaction patterns](../product/interaction-patterns.md#sheets)) |

## Component dimensions

One ladder. Components that do the same job share a height. For a box that holds text, the height is a minimum (`min-h-*` plus vertical padding), so larger text can grow it ([typography](typography.md#wrapping-and-truncation)).

| pt | Class | Components |
|---:|---|---|
| 60 | `h-15` | Floating tab bar pill |
| 52 | `h-13` | Primary/secondary buttons (sheet footers), list rows (min) |
| 48 | `h-12` | Inputs/fields, capsule (min, and width), subtask rows |
| 44 | `h-11` | Medium buttons (in cards), steppers, habit check button, mood circles, icon picker grid cells, **minimum touch target** |
| 40 | `size-10` | Icon buttons, project tile, back row |
| 36 | `h-9` | Chips, week-strip date circle, Inbox add button |
| 32 | `h-8` | Small chips (in cards and on the timeline), small icon buttons, segment buttons, color swatches, activity sheet ICON row circles, More tiles, agenda icon |
| 24 | `h-6` | Tags, check ring (`hitSlop` 10 makes a 44 target), routine step numbers |

### Activity sheet spine

Sections sit 16 apart (`gap-4`), with each label 8 above its content (`gap-2`). The COLOR row is a horizontal scroll that runs edge to edge (`bleed-page`) and starts at the cards' 20pt inset (`px-page`). Its cells are a 32pt color wheel that opens the color drawer, a 2pt × 24pt divider, the nine named hues, then the custom swatch once one is set. Every circle is 32pt, with `hitSlop` up to 44. The picked color draws a 2pt `surface` ring inside the swatch, 2pt from its edge. An item that passes the page inset on either side turns soft (`SoftEdgeItem` in [components](components.md)). The identity row is 56 tall: a 56pt circle filled with the activity's color, its icon in `inkClassOn`, that opens the icon picker, beside a pill-shaped title field.

Picker sheets (date, time, repeat, color, icon) sit on `elevated` with no grabber, with 20 above the header. Their fills are translucent ink (`bg-ink/8`, `ChipTone.TRANSLUCENT`). They keep the native home-indicator zone clear and add 8 below the last control (`Drawer`). Don't pull the body down into that zone. Color presets use the COLOR row's swatch. Every sheet header button is 44pt (`IconButtonSize.LG`).

## Content density

- Lists and cards breathe at 12 gaps; never stack cards with no gap.
- Do not wrap a single row in a card if the screen already shows it as a list group.
- Cards: `bg-card rounded-card`, no border. No shadows.
- List groups: one card with hairline separators (`dk-list` / `dk-li` in the prototype). Rows are min 52 (48 for compact rows), with 16 side padding and 12 gaps.
- Use a horizontal scroll (habits row, filter chips, kanban, milestone tags) instead of wrapping when items are peers and order matters.

## Alignment

- Left edges align to the 20pt page grid. Icons in rows sit in a fixed-width slot so text columns line up.
- Right-aligned values (counts, durations, times) use tabular figures.
- Vertical centering: rows center their content. Cards with multi-line text top-align the leading ring (2pt offset) with the first line.
- Visual centers matter more than boxes. The timeline's ring is centered on the first 48pt of the capsule, not on the whole row.
