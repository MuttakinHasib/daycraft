import { hueColors, hueTints, withOpacity } from '@daycraft/design-tokens';
import { formatDuration, type ActivityHue } from '@daycraft/domain';
import { memo, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

export interface HeadlineCopy {
  before: string;
  /** The highlighted words: a soft marker in the step's hue (onboarding doc). */
  highlight: string;
  after: string;
  hue: ActivityHue;
  sub?: string;
}

interface HeadlineProps extends HeadlineCopy {
  /** "Step 1 of 3" on setup steps. */
  step: string | null;
  /** With `countTo`, the highlight counts up from 0 to it instead of showing at once (the intro's cost beat). */
  counting?: boolean;
  countTo?: number;
}

const HEAD_FADE_MS = 280;
const COUNT_MS = 1000;

// Built once: a new builder per render would restart the fade on every parent render.
const HEAD_ENTERING = FadeIn.duration(HEAD_FADE_MS);

// The display line box (1.1) leaves only 3pt above the ascenders but room for descenders below. The marker reaches
// 3pt above the box so the space around the word reads even, like the 6pt at its sides.
const MARKER_INSET = { top: -3, bottom: 0 };

const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean);

/** The intro's cost beat counts its headline up from 0 to `to`. */
function useCountUp(counting: boolean, to: number): number {
  const reduceMotion = useReducedMotion();
  const active = counting && !reduceMotion;
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const startedAt = Date.now();
    let frame = 0;
    const tick = () => {
      const progress = Math.min(1, (Date.now() - startedAt) / COUNT_MS);
      setValue(Math.round((to * (1 - (1 - progress) ** 3)) / 5) * 5);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      setValue(0);
    };
  }, [active, to]);
  return active ? value : to;
}

/** Step counter, headline with its highlight, and the line under it. Screen readers hear the plain sentence. */
function HeadlineBase({ step, before, highlight, after, hue, sub, counting, countTo }: HeadlineProps) {
  // The count-up lives here so its per-tick state changes re-render only this line, not the screen around it.
  const counted = useCountUp(counting === true, countTo ?? 0);
  const shownHighlight = counting ? formatDuration(counted) : highlight;
  // A nested Text's background can't be padded or rounded evenly, so each word is its own Text and the marker is a
  // View; the row wraps between words like a sentence.
  const attached = after.match(/^\S*/)?.[0] ?? '';
  const beforeWords = wordsOf(before);
  const afterWords = wordsOf(after.slice(attached.length));
  const word = (text: string, index: number) => (
    <Text key={index} className="type-display text-ink">
      {`${text} `}
    </Text>
  );

  // Keyed on the lead-in, which every screen has its own of: the highlight can count up while on screen, and a key
  // that followed it would restart the fade on each tick, leaving the headline unseen until the count ended.
  return (
    <Animated.View key={before} entering={HEAD_ENTERING} className="gap-2 px-page">
      {step && <Text className="type-label text-ink-subtle uppercase">{step}</Text>}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={before + highlight + after}
        className="flex-row flex-wrap items-center"
      >
        {beforeWords.map(word)}
        <View className="flex-row items-center">
          <View className="px-1.5">
            <View
              style={{ ...MARKER_INSET, backgroundColor: withOpacity(hueColors[hue], hueTints.highlight) }}
              className="absolute inset-x-0 rounded-tile"
            />
            {/* Tabular numerals and a floor under the width: the counting text never re-wraps the row. */}
            <Text
              style={counting ? { fontVariant: ['tabular-nums' as const], minWidth: 72 } : undefined}
              className="type-display text-ink"
            >
              {shownHighlight}
            </Text>
          </View>
          <Text className="type-display text-ink">{`${attached}${afterWords.length ? ' ' : ''}`}</Text>
        </View>
        {afterWords.map(word)}
      </View>
      {sub ? <Text className="type-body-sm font-sans-medium text-ink-muted">{sub}</Text> : <View />}
    </Animated.View>
  );
}

/** Memoized: keystrokes and ticks elsewhere on the screen don't re-render the headline's words. */
export const Headline = memo(HeadlineBase);
