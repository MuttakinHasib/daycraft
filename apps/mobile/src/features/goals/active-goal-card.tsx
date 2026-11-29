import { formatTargetDate, goalProgress, nextMilestone, type Goal, type ISODate } from '@daycraft/domain';
import { Pressable, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn } from '@/components/ui';

import { GoalProgressBar, useGoalInks } from './goal-progress';
import { openGoal } from './open-goal';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface ActiveGoalCardProps {
  goal: Goal;
  today: ISODate;
}

/** An active goal on the Goals tab: what it is, how far along it is and what comes next. Opens Goal detail. */
export function ActiveGoalCard({ goal, today }: ActiveGoalCardProps) {
  const inks = useGoalInks(goal.hue);
  const percent = goalProgress(goal.milestones);
  const next = nextMilestone(goal.milestones);
  const by = goal.targetDate === null ? null : `By ${formatTargetDate(goal.targetDate, today)}`;
  const nextLine = next && `Next · ${next.title}`;
  // A Pressable is one accessible element (React Native makes it one), so its label says all the card shows.
  const label = [goal.title, `${percent} percent complete`, by, nextLine].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => openGoal(goal.id)}
      className="rounded-field bg-card p-3 active:opacity-70"
    >
      <View className="flex-row items-center gap-2.5">
        <View
          style={{ backgroundColor: colorValue(goal.hue) }}
          className="size-10 items-center justify-center rounded-full"
        >
          <Icon name={goal.icon} size={20} colorClassName={inkClassOn(goal.hue)} />
        </View>
        <View className="min-w-0 flex-1">
          <Text numberOfLines={2} className="type-body font-sans-semibold text-ink">
            {goal.title}
          </Text>
          {by && (
            <Text style={TABULAR} className="type-meta text-ink-subtle">
              {by}
            </Text>
          )}
        </View>
        <Text style={[TABULAR, { color: inks.text }]} className="type-control font-sans-semibold">
          {`${percent}%`}
        </Text>
      </View>
      <View className="mt-2">
        <GoalProgressBar hue={goal.hue} percent={percent} />
      </View>
      {nextLine && (
        <View className="mt-2.5 flex-row items-center gap-1.5">
          <Icon name="flag" size={13} color={inks.line} />
          <Text numberOfLines={1} className="min-w-0 flex-1 type-meta text-ink-muted">
            {nextLine}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
