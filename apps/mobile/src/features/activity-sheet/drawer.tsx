import { durations, easing } from '@daycraft/design-tokens';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useReducedMotion,
  withTiming,
  type EntryExitAnimationFunction,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPanel, Icon, IconButton, IconButtonSize, sheetUp } from '@/components/ui';
import { cn } from '@/lib/cn';

const snap = Easing.bezier(...easing.snap);

// The card floats this far inside the screen edges.
const FLOAT_INSET = 8;
// A drawer never grows past this share of the screen; taller content scrolls inside.
const CARD_MAX_HEIGHT = '90%';

const sheetDown: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: {
      opacity: 1,
      transform: [{ translateY: 0 }],
    },
    animations: {
      opacity: withTiming(0, { duration: durations.fadeIn }),
      transform: [{ translateY: withTiming(48, { duration: durations.fadeIn, easing: snap }) }],
    },
  };
};

const scrimIn = FadeIn.duration(durations.fadeIn);
const scrimOut = FadeOut.duration(durations.fadeIn);

interface DrawerProps {
  onClose: () => void;
  children: ReactNode;
}

/**
 * The shared drawer over the Activity sheet (date, time, repeat, color): an inset glass card over a
 * scrim that dims what is behind it. The scrim and × dismiss back to the sheet; the motion is the
 * standard sheet-up snap, dropped for Reduce Motion. One drawer at a time — the caller holds the
 * open drawer in a single slot, so opening one closes any other.
 */
export function Drawer({ onClose, children }: DrawerProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  return (
    <View className="absolute inset-0 z-50 justify-end">
      <Animated.View
        entering={reduceMotion ? undefined : scrimIn}
        exiting={reduceMotion ? undefined : scrimOut}
        className="absolute inset-0 bg-scrim"
      >
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} className="flex-1" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        entering={reduceMotion ? undefined : sheetUp}
        exiting={reduceMotion ? undefined : sheetDown}
        style={{ margin: FLOAT_INSET, marginBottom: insets.bottom + FLOAT_INSET }}
      >
        <GlassPanel rounded maxHeight={CARD_MAX_HEIGHT}>
          {/* `handled` keeps an icon-grid tap working with the search field's keyboard up. */}
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
            {children}
          </ScrollView>
        </GlassPanel>
      </Animated.View>
    </View>
  );
}

interface DrawerHeaderProps {
  /** "Pick a date", "Pick a time", "Repeat", "Choose a color". */
  title: string;
  /** The live value beside the centred title: the picked date, the derived duration, the summary. */
  chip?: string;
  /** Renders the chip as plain text in this color instead of the soft pill — the color drawer's resolved hex. */
  chipColor?: string;
  onClose: () => void;
  /** The accent check: commits the drawer's value back to the sheet and closes the drawer. Absent
   * when the drawer commits on tap instead (the date drawer). */
  onConfirm?: () => void;
  /** What the check says to VoiceOver, such as "Set date". */
  confirmLabel?: string;
  confirmDisabled?: boolean;
}

/**
 * The drawer's chrome, per the header pattern (interaction-patterns "Sheet headers: confirm check"):
 * a grabber and a × that both close, the centred title with its value chip, and — for drawers that
 * commit explicitly — the filled accent check. There is no bottom CTA anywhere on a drawer.
 */
export function DrawerHeader({
  title,
  chip,
  chipColor,
  onClose,
  onConfirm,
  confirmLabel,
  confirmDisabled = false,
}: DrawerHeaderProps) {
  return (
    <View>
      <View className="items-center pt-3 pb-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={12}
          onPress={onClose}
          className="h-1.5 w-9 rounded-full bg-line-strong"
        />
      </View>
      <View className="flex-row items-center gap-2 px-4 pb-4">
        {/* Equal 36pt side slots keep the title + chip group centred between × and the check. */}
        <View className="size-9 items-center justify-center">
          <IconButton icon="x" size={IconButtonSize.SM} accessibilityLabel="Close" onPress={onClose} />
        </View>
        <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2">
          <Text accessibilityRole="header" numberOfLines={1} className="type-heading text-ink">
            {title}
          </Text>
          {chip &&
            (chipColor ? (
              <Text numberOfLines={1} style={{ color: chipColor }} className="shrink-0 type-heading">
                {chip}
              </Text>
            ) : (
              <View className="h-8 shrink-0 items-center justify-center rounded-full bg-accent-soft px-3">
                <Text numberOfLines={1} className="type-control text-accent-text">
                  {chip}
                </Text>
              </View>
            ))}
        </View>
        {onConfirm ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={confirmLabel}
            accessibilityState={{ disabled: confirmDisabled }}
            disabled={confirmDisabled}
            hitSlop={4}
            onPress={onConfirm}
            className={cn('size-9 items-center justify-center rounded-full bg-accent active:opacity-85', {
              'opacity-50': confirmDisabled,
            })}
          >
            <Icon name="check" size={18} strokeWidth={2.4} colorClassName="text-on-accent" />
          </Pressable>
        ) : (
          <View className="size-9" />
        )}
      </View>
    </View>
  );
}
