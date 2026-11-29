import {
  formatTargetDate,
  goalMilestoneRows,
  goalProgress,
  milestoneCountLine,
  todayISO,
  type Goal,
  type ISODate,
} from '@daycraft/domain';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { colorValue, Icon, IconButton, IconButtonSize, inkClassOn, SectionLabel } from '@/components/ui';
import { useGoal } from '@/data/goal-store';
import { useKeyboardInset } from '@/features/activity-sheet/use-keyboard-inset';
import { useNow } from '@/lib/use-now';
import { useTopInset } from '@/lib/use-top-inset';

import { GoalProgressBar, GoalRing } from './goal-progress';
import { AddMilestoneRow, MilestoneCard } from './milestone-list';
import { useDeleteGoal } from './use-delete-goal';

const HERO_RING_SIZE = 52;
const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface GoalDetailScreenProps {
  id: string;
}

/**
 * One goal on a screen pushed over the Goals tab, read live. Once the goal is gone, whether deleted here or from
 * its sheet, the screen goes back to the list as soon as it is the one in front.
 */
export function GoalDetailScreen({ id }: GoalDetailScreenProps) {
  const goal = useGoal(id);
  // The last goal read stays drawn while a deleted goal's screen leaves.
  const [shown, setShown] = useState(goal);
  if (goal && goal !== shown) setShown(goal);
  const focused = useIsFocused();
  const gone = goal === null;
  useEffect(() => {
    // While the sheet is in front, going back would close it and leave this screen.
    if (gone && focused) router.back();
  }, [gone, focused]);

  if (!shown) return <View className="flex-1 bg-canvas" />;
  return <GoalDetail goal={shown} />;
}

interface GoalDetailProps {
  goal: Goal;
}

function GoalDetail({ goal }: GoalDetailProps) {
  const topInset = useTopInset();
  const today = todayISO(useNow());
  const deleteGoal = useDeleteGoal();
  const { scrollRef, keyboardHeight, revealFocusedField, handleScroll, handleLayout } = useKeyboardInset();
  const done = goal.milestones.filter((milestone) => milestone.done).length;
  return (
    <View style={{ paddingTop: topInset }} className="flex-1 bg-canvas">
      <View className="flex-row items-center justify-between px-5 py-2">
        <IconButton icon="chev-l" size={IconButtonSize.LG} accessibilityLabel="Back" onPress={() => router.back()} />
        <View className="flex-row gap-2.5">
          <IconButton
            icon="edit"
            size={IconButtonSize.LG}
            accessibilityLabel="Edit goal"
            onPress={() => router.push({ pathname: '/goal/new', params: { id: goal.id } })}
          />
          {/* The menu opens on tap, so there is nothing for onPress to do. */}
          <IconButton
            icon="more"
            size={IconButtonSize.LG}
            accessibilityLabel="More"
            onPress={() => {}}
            menu={{
              items: [{ label: 'Delete goal', icon: 'trash', destructive: true, onPress: () => deleteGoal(goal) }],
            }}
          />
        </View>
      </View>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onLayout={handleLayout}
        // The add field appears below the last row, so the content grows under it.
        onContentSizeChange={revealFocusedField}
        contentInset={{ bottom: keyboardHeight }}
        scrollIndicatorInsets={{ bottom: keyboardHeight }}
        contentContainerClassName="grow"
      >
        <GoalHero goal={goal} today={today} />
        <View className="mt-5 grow gap-3 rounded-t-sheet border-t border-line bg-surface px-5 pt-6 pb-30">
          <SectionLabel>{`Milestones · ${done} of ${goal.milestones.length}`}</SectionLabel>
          <View className="gap-1.5">
            {goalMilestoneRows(goal, today).map((row) => (
              <MilestoneCard key={row.milestone.id} row={row} hue={goal.hue} />
            ))}
            <AddMilestoneRow goalId={goal.id} onFieldFocus={revealFocusedField} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

interface GoalHeroProps {
  goal: Goal;
  today: ISODate;
}

/** The goal at a glance: icon, title, target date, progress and, when it has any, its notes. */
function GoalHero({ goal, today }: GoalHeroProps) {
  const percent = goalProgress(goal.milestones);
  return (
    <View className="gap-3 px-5 pt-3">
      <View className="flex-row items-center gap-3">
        <View
          style={{ backgroundColor: colorValue(goal.hue) }}
          className="size-11 items-center justify-center rounded-full"
        >
          <Icon name={goal.icon} size={22} colorClassName={inkClassOn(goal.hue)} />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text accessibilityRole="header" className="type-heading text-ink">
            {goal.title}
          </Text>
          {goal.targetDate && (
            <Text style={TABULAR} className="type-meta text-ink-muted">
              {`By ${formatTargetDate(goal.targetDate, today)}`}
            </Text>
          )}
        </View>
        <View accessible accessibilityRole="image" accessibilityLabel={`${percent} percent complete`}>
          <GoalRing hue={goal.hue} percent={percent} size={HERO_RING_SIZE} />
        </View>
      </View>
      <GoalProgressBar hue={goal.hue} percent={percent} />
      <View className="flex-row justify-between gap-3">
        <Text style={TABULAR} className="type-meta text-ink-muted">
          {milestoneCountLine(goal.milestones)}
        </Text>
        <Text style={TABULAR} className="type-meta text-ink-muted">
          {`${percent}% complete`}
        </Text>
      </View>
      {goal.notes !== '' && <Text className="type-body-sm text-ink">{goal.notes}</Text>}
    </View>
  );
}
