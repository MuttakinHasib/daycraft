import {
  goalProgress,
  targetLine,
  type ActivityColor,
  type Goal,
  type ISODate,
  type Milestone,
} from '@daycraft/domain';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, strokeColor, useToast } from '@/components/ui';
import { goalRepository } from '@/data/goal-store';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

import { GoalRing } from './goal-progress';

const CARD_RING_SIZE = 56;
const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface GoalCardProps {
  goal: Goal;
  today: ISODate;
}

/**
 * The Goals card (navigation-and-modules): a 56pt ring in the goal's hue with the percent inside, then the
 * title and, when the goal has one, the target line with its flag, and the milestone checklist
 * below. Tapping the ring or title opens Goal detail; tapping a milestone toggles it and stays here.
 */
export function GoalCard({ goal, today }: GoalCardProps) {
  const percent = goalProgress(goal.milestones);
  const line = targetLine(goal.targetDate, today);
  return (
    <View className="rounded-card bg-card p-4">
      {/* A Pressable is one accessible element (React Native makes it one), so its label carries the goal's
          title with the "N percent complete" the ring shows. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${goal.title}, ${percent} percent complete`}
        onPress={() => router.push({ pathname: '/goals/[id]', params: { id: goal.id } })}
        className="flex-row items-center gap-4 active:opacity-70"
      >
        <GoalRing hue={goal.hue} percent={percent} size={CARD_RING_SIZE} />
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={2} className="type-activity font-sans-semibold text-ink">
            {goal.title}
          </Text>
          {line && (
            <View className="flex-row items-center gap-1.5">
              <Icon name="flag" size={13} colorClassName="text-ink-muted" />
              <Text style={TABULAR} className="type-meta font-sans-semibold text-ink-muted">
                {line}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
      {goal.milestones.length > 0 && (
        <View className="mt-3.5 gap-0.5">
          {goal.milestones.map((milestone) => (
            <MilestoneRow key={milestone.id} hue={goal.hue} milestone={milestone} />
          ))}
        </View>
      )}
    </View>
  );
}

interface MilestoneRowProps {
  hue: ActivityColor;
  milestone: Milestone;
}

/** One milestone row (the reference's checklist): a 20pt square filled and outlined in the goal's hue when
 * done, outlined in `line-strong` when open, and its 14pt medium title struck through and dimmed when done. */
function MilestoneRow({ hue, milestone }: MilestoneRowProps) {
  const toast = useToast();
  const colors = useThemeColors();
  // The row is 36 tall; the slop reaches the 44pt target, as the chip does for its 36.
  const toggle = () => {
    const done = goalRepository.toggleMilestone(milestone.id);
    if (done) toast(`Milestone reached · ${milestone.title}`);
  };
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: milestone.done }}
      accessibilityLabel={milestone.done ? `Mark not done: ${milestone.title}` : `Complete: ${milestone.title}`}
      hitSlop={{ top: 4, bottom: 4 }}
      onPress={toggle}
      className="min-h-9 flex-row items-center gap-2.5 active:opacity-70"
    >
      <View
        style={{
          borderColor: milestone.done ? strokeColor(hue) : colors['line-strong'],
          backgroundColor: milestone.done ? colorValue(hue) : undefined,
        }}
        className="size-5 items-center justify-center rounded-check border-2"
      >
        {milestone.done && <Icon name="check" size={12} strokeWidth={3.2} colorClassName={inkClassOn(hue)} />}
      </View>
      <Text
        className={cn('type-body-sm font-sans-medium', {
          'text-ink': !milestone.done,
          'text-ink-muted line-through': milestone.done,
        })}
      >
        {milestone.title}
      </Text>
    </Pressable>
  );
}
