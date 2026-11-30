import {
  ActivityHue,
  EVERY_DAY,
  isActivityHue,
  ONCE_A_DAY,
  Repeat,
  todayISO,
  validateHabitName,
  weekdaySetSummary,
  type Habit,
  type IconName,
} from '@daycraft/domain';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Button, colorValue, Icon, inkClassOn, IconButton, IconButtonSize, useToast } from '@/components/ui';
import { habitRepository } from '@/data/habit-store';
import { ColourIconSheet } from '@/features/activity-sheet/colour-sheets';
import { openPicker, subscribePick, type PickResult } from '@/features/activity-sheet/pick-channel';
import type { RepeatDrawerParams } from '@/features/activity-sheet/repeat-drawer';
import { ValueRow } from '@/features/activity-sheet/spine-value-row';
import { SubSheet } from '@/features/activity-sheet/sub-sheet';
import { useThemeColors } from '@/theme/app-theme';

import { useHabitSheetDetents } from './use-habit-sheet-detents';

// The habit sheet (reference: sheet-new-habit, prototype's save behaviour): the button is always enabled and a
// blank name toasts "Name your habit first" instead of saving. Colour and icon change in the activity sheet's
// own picker (Q9). Edit habit opens the same sheet pre-filled and saves in place. The sheet opens at the height of
// its content and can be pulled up to full.

interface HabitSheetProps {
  /** Pre-fills the sheet for Edit habit. */
  habit?: Habit;
}

export function HabitSheet({ habit }: HabitSheetProps) {
  const toast = useToast();
  const colors = useThemeColors();
  const [name, setName] = useState(habit?.name ?? '');
  const [hue, setHue] = useState<ActivityHue>(habit?.hue ?? ActivityHue.SAGE);
  const [icon, setIcon] = useState<IconName>(habit?.icon ?? 'leaf');
  const [weekdays, setWeekdays] = useState<readonly number[]>(habit?.weekdays ?? EVERY_DAY);
  const [colourOpen, setColourOpen] = useState(false);
  // The colour and icon picker needs the full sheet to draw in.
  const { detents, measureContent } = useHabitSheetDetents(colourOpen);

  useEffect(
    () =>
      subscribePick((result: PickResult) => {
        if (result.kind === 'repeat' && result.weekdays?.length) setWeekdays(result.weekdays);
      }),
    [],
  );
  const openRepeat = () => {
    const params: RepeatDrawerParams = {
      date: todayISO(new Date()),
      repeat: Repeat.WEEKLY,
      weekdays: [...weekdays],
      requiresDay: true,
    };
    openPicker('/activity/pick-repeat', params);
  };

  const save = () => {
    const message = validateHabitName(name);
    if (message) {
      toast(message);
      return;
    }
    const changes = { name: name.trim(), icon, hue, weekdays };
    if (habit) {
      habitRepository.update(habit.id, changes);
      toast('Habit saved');
    } else {
      habitRepository.create({ ...changes, count: ONCE_A_DAY, reminderTime: null });
      toast('Habit added · tap it to check in');
    }
    router.back();
  };

  return (
    <View className="flex-1 bg-surface">
      <Stack.Screen options={{ sheetAllowedDetents: detents }} />
      <View onLayout={measureContent}>
        <View className="flex-row items-center justify-between px-page pt-4">
          <Text accessibilityRole="header" className="type-heading text-ink">
            {habit ? 'Edit habit' : 'New habit'}
          </Text>
          <IconButton touchOnTop icon="x" size={IconButtonSize.LG} accessibilityLabel="Close" onPress={() => router.back()} />
        </View>
        <View className="flex-row items-center gap-4 px-page pt-6">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Colour and icon"
            onPress={() => setColourOpen(true)}
            style={{ backgroundColor: colorValue(hue) }}
            className="size-14 items-center justify-center rounded-full active:opacity-80"
          >
            <Icon name={icon} size={24} colorClassName={inkClassOn(hue)} />
          </Pressable>
          <TextInput
            accessibilityLabel="Habit name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Drink water, Stretch"
            placeholderTextColor={colors['ink-subtle']}
            className="h-touch flex-1 border-b border-line type-heading text-ink"
          />
        </View>
        <View className="px-page pt-6">
          <View className="overflow-hidden rounded-card bg-card">
            <ValueRow first icon="repeat" label="Repeat" value={weekdaySetSummary(weekdays)} onPress={openRepeat} />
          </View>
        </View>
        <View className="px-page pt-6 pb-8">
          <Button onPress={save}>{habit ? 'Save' : 'Add habit'}</Button>
        </View>
      </View>
      {colourOpen && (
        <SubSheet onClose={() => setColourOpen(false)}>
          <ColourIconSheet
            color={hue}
            icon={icon}
            title={name}
            onChange={(change) => {
              if (change.hue && isActivityHue(change.hue)) setHue(change.hue);
              if (change.icon) setIcon(change.icon);
            }}
            onClose={() => setColourOpen(false)}
          />
        </SubSheet>
      )}
    </View>
  );
}
