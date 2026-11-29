import {
  repeatInputSummary,
  weekdayName,
  weekdaySetSummary,
  weekdaysOf,
  type RepeatInput,
} from '@daycraft/domain';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Chip, ChipSize, ChipTone } from '@/components/ui';
import { cn } from '@/lib/cn';

import { Drawer, DrawerHeader } from './drawer';

// The quick presets: they set the circles, they are not stored values (weekdayOf numbers, 0 = Sunday).
const PRESETS: readonly { label: string; days: readonly number[] }[] = [
  { label: 'Never', days: [] },
  { label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] },
];

// The toggles read Monday first, like the summary; weekdayOf numbers, 0 = Sunday.
const TOGGLE_DAYS: readonly number[] = [1, 2, 3, 4, 5, 6, 0];

interface RepeatDrawerProps {
  /** The sheet's current repeat: the drawer opens with its weekday set when it has one, else with just its summary. */
  repeat: RepeatInput;
  onClose: () => void;
  /** The header check commits the picked weekdays (0 = Sunday); null keeps the current repeat untouched. */
  onCommit: (weekdays: number[] | null) => void;
}

/**
 * "Repeat": seven day toggles over a glass hairline, with the Never / Every day / Weekdays / Weekends
 * presets beneath. The circles are the only state — a preset or a tap rearranges them, deselecting
 * every day means one-time, and the header chip mirrors the selection live. A repeat the drawer
 * cannot represent (daily, monthly) opens with its current summary and stays that way until a toggle
 * or a preset sets a new pattern.
 */
export function RepeatDrawer({ repeat, onClose, onCommit }: RepeatDrawerProps) {
  // Null while nothing is picked yet: a repeat without a weekday set, which a tap or preset replaces.
  const [days, setDays] = useState<readonly number[] | null>(() => weekdaysOf(repeat));
  const chip = days === null ? repeatInputSummary(repeat) : weekdaySetSummary(days);
  const toggle = (day: number) =>
    setDays((current) => {
      const picked = new Set(current ?? []);
      if (picked.has(day)) picked.delete(day);
      else picked.add(day);
      return [...picked].sort((a, b) => a - b);
    });
  return (
    <Drawer>
      <DrawerHeader
        title="Repeat"
        chip={chip}
        onClose={onClose}
        onConfirm={() => onCommit(days === null ? null : [...days])}
        confirmLabel="Set repeat"
      />
      <View className="h-px bg-ink/8" />
      <View className="flex-row gap-1 px-4 pb-5 pt-3">
        {TOGGLE_DAYS.map((day) => {
          const selected = (days ?? []).includes(day);
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={weekdayName(day)}
              onPress={() => toggle(day)}
              className={cn('aspect-square flex-1 items-center justify-center rounded-full active:opacity-85', {
                'bg-accent': selected,
                'bg-ink/8': !selected,
              })}
            >
              <Text
                className={cn('type-activity font-sans-medium', {
                  'text-on-accent': selected,
                  'text-ink-muted': !selected,
                })}
              >
                {weekdayName(day).charAt(0)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View className="flex-row items-center justify-between px-4 pb-2">
        {PRESETS.map((preset) => (
          <Chip key={preset.label} size={ChipSize.SM} tone={ChipTone.TRANSLUCENT} onPress={() => setDays(preset.days)}>
            {preset.label}
          </Chip>
        ))}
      </View>
    </Drawer>
  );
}
