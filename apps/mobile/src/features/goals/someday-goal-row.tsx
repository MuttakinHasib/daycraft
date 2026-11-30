import type { Goal } from '@daycraft/domain';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui';

import { openGoal } from './open-goal';

interface SomedayGoalRowProps {
  goal: Goal;
}

/** A Someday goal on the Goals tab: quiet, with no color or progress, so ideas don't compete with active goals. */
export function SomedayGoalRow({ goal }: SomedayGoalRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={goal.title}
      onPress={() => openGoal(goal.id)}
      className="min-h-touch flex-row items-center gap-2.5 rounded-field bg-card px-3 py-2 active:opacity-70"
    >
      <View className="size-7 items-center justify-center rounded-full bg-sunken">
        <Icon name={goal.icon} size={15} colorClassName="text-ink-subtle" />
      </View>
      <Text numberOfLines={2} className="min-w-0 flex-1 type-body font-sans-medium text-ink-muted">
        {goal.title}
      </Text>
      <Icon name="chev-r" size={16} colorClassName="text-ink-subtle" />
    </Pressable>
  );
}
