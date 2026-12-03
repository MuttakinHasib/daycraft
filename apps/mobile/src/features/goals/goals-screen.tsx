import { milestoneCountLine, splitGoals, todayISO, type Goal, type ISODate } from '@daycraft/domain';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Chip, ChipTone, SectionLabel } from '@/components';
import { useGoals } from '@/data/goals/goal-store';
import { useNow } from '@/lib/use-now';
import { useTopInset } from '@/lib/use-top-inset';

import { ActiveGoalCard } from './active-goal-card';
import { DashedAddRow } from './dashed-add-row';
import { GoalsHeader } from './goals-header';
import { SomedayGoalRow } from './someday-goal-row';

const openNewGoal = () => router.push('/goal/new');

/** The Goals tab: the date header over a panel with the goals, or the empty state. */
export function GoalsScreen() {
  const topInset = useTopInset();
  const goals = useGoals();
  const today = todayISO(useNow());
  return (
    <View style={{ paddingTop: topInset }} className="flex-1 bg-canvas">
      <GoalsHeader goals={goals} today={today} />
      <View className="mt-2 flex-1 overflow-hidden rounded-t-sheet border-t border-line bg-surface">
        {/* The bottom padding lets the last row scroll above the tab bar. */}
        <ScrollView contentContainerClassName="gap-6 px-page pt-6 pb-30">
          {goals.length === 0 ? <NoGoals /> : <GoalSectionList goals={goals} today={today} />}
        </ScrollView>
      </View>
    </View>
  );
}

function NoGoals() {
  return (
    <View className="gap-4">
      <Text className="type-activity font-sans-semibold text-ink">No goals yet.</Text>
      <Chip tone={ChipTone.ACCENT} icon="plus" onPress={openNewGoal} accessibilityLabel="New goal">
        New goal
      </Chip>
    </View>
  );
}

interface GoalSectionListProps {
  goals: Goal[];
  today: ISODate;
}

/** Active goals as cards, a New goal row, then Someday goals. */
function GoalSectionList({ goals, today }: GoalSectionListProps) {
  const { active, someday } = splitGoals(goals);
  const activeMilestones = active.flatMap((goal) => goal.milestones);
  return (
    <>
      <View className="gap-2">
        {active.length > 0 && (
          <View className="gap-3">
            <SectionLabel>{`Active · ${milestoneCountLine(activeMilestones)}`}</SectionLabel>
            <View className="gap-2">
              {active.map((goal) => (
                <ActiveGoalCard key={goal.id} goal={goal} today={today} />
              ))}
            </View>
          </View>
        )}
        <DashedAddRow label="New goal" onPress={openNewGoal} />
      </View>
      {someday.length > 0 && (
        <View className="gap-3">
          <SectionLabel>Someday</SectionLabel>
          <View className="gap-1.5">
            {someday.map((goal) => (
              <SomedayGoalRow key={goal.id} goal={goal} />
            ))}
          </View>
        </View>
      )}
    </>
  );
}
