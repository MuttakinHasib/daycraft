import { MilestoneState, type ActivityColor, type GoalMilestoneListRow } from '@daycraft/domain';
import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { colorValue, Icon, inkClassOn, ONE_LINE_FIELD, strokeColor, useToast } from '@/components/ui';
import { goalRepository } from '@/data/goal-store';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

const ADD_LABEL = 'Add milestone';

interface MilestoneCardProps {
  row: GoalMilestoneListRow;
  hue: ActivityColor;
}

/** One milestone on Goal detail: its mark, title and second line, with a Next chip on the one to focus on. */
export function MilestoneCard({ row, hue }: MilestoneCardProps) {
  const { milestone, state, detail } = row;
  const toast = useToast();
  const colors = useThemeColors();
  const done = state === MilestoneState.DONE;
  const toggle = () => {
    if (goalRepository.toggleMilestone(milestone.id)) toast(`Milestone reached · ${milestone.title}`);
  };
  return (
    <View className="min-h-13 flex-row items-center gap-2.5 rounded-field bg-card px-3 py-1">
      {/* A 44pt target around the 24pt circle; the negative margin keeps the row laid out around the circle. */}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={milestone.title}
        onPress={toggle}
        className="-mx-2.5 size-11 items-center justify-center active:opacity-70"
      >
        <View
          style={{
            borderColor: done ? strokeColor(hue) : colors['line-strong'],
            backgroundColor: done ? colorValue(hue) : undefined,
          }}
          className="size-6 items-center justify-center rounded-full border-2"
        >
          {done && <Icon name="check" size={14} strokeWidth={3.2} colorClassName={inkClassOn(hue)} />}
        </View>
      </Pressable>
      <View className="min-w-0 flex-1 py-1.5">
        <Text className={cn('type-body font-sans-medium', { 'text-ink': !done, 'text-ink-muted': done })}>
          {milestone.title}
        </Text>
        {detail && <Text className="type-meta text-ink-subtle">{detail}</Text>}
      </View>
      {state === MilestoneState.NEXT && (
        <View className="rounded-full bg-accent-soft px-3 py-1">
          <Text className="type-micro font-sans-semibold uppercase text-accent-text">Next</Text>
        </View>
      )}
    </View>
  );
}

interface AddMilestoneRowProps {
  goalId: string;
  /** The field took focus: the screen keeps it above the keyboard. */
  onFieldFocus: () => void;
}

/**
 * The dashed row that turns into a field. Return adds a non-blank title and drops a blank one. Leaving the field
 * blank also turns it back. With text in it the field stays, so nothing typed is lost or saved unasked.
 */
export function AddMilestoneRow({ goalId, onFieldFocus }: AddMilestoneRowProps) {
  const colors = useThemeColors();
  const [adding, setAdding] = useState(false);
  const title = useRef('');
  const mark = (
    <View className="size-7 items-center justify-center rounded-full border-2 border-dashed border-line-strong">
      <Icon name="plus" size={14} colorClassName="text-ink-subtle" />
    </View>
  );
  if (!adding) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ADD_LABEL}
        onPress={() => {
          title.current = '';
          setAdding(true);
        }}
        className="min-h-11 flex-row items-center gap-2.5 px-3 active:opacity-70"
      >
        {mark}
        <Text className="type-body font-sans-medium text-ink-subtle">{ADD_LABEL}</Text>
      </Pressable>
    );
  }
  return (
    <View className="min-h-11 flex-row items-center gap-2.5 px-3">
      {mark}
      <TextInput
        autoFocus
        accessibilityLabel={ADD_LABEL}
        onFocus={onFieldFocus}
        onChangeText={(typed) => {
          title.current = typed;
        }}
        onSubmitEditing={() => {
          goalRepository.appendMilestone(goalId, title.current);
          title.current = '';
          setAdding(false);
        }}
        onBlur={() => {
          if (title.current.trim() === '') setAdding(false);
        }}
        returnKeyType="done"
        placeholder={ADD_LABEL}
        placeholderTextColor={colors['ink-subtle']}
        style={ONE_LINE_FIELD}
        className="h-11 min-w-0 flex-1 type-body font-sans-medium text-ink"
      />
    </View>
  );
}
