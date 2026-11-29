import { milestoneCountLine, splitGoals, todayISO } from '@daycraft/domain';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Chip, ChipTone, SectionLabel } from '@/components/ui';
import { useGoals } from '@/data/goal-store';
import { TabScreen } from '@/features/navigation/tab-screen';
import { useNow } from '@/lib/use-now';

import { ActiveGoalCard } from './active-goal-card';
import { DashedAddRow } from './dashed-add-row';
import { SomedayGoalRow } from './someday-goal-row';

const DESCRIPTION = 'Long-term direction, broken into milestones.';

const openNewGoal = () => router.push('/goal/new');

/** The Goals tab: active goals as cards, a New goal row, then Someday goals; or the empty state. */
export function GoalsScreen() {
  const goals = useGoals();
  const today = todayISO(useNow());

  if (goals.length === 0) {
    return (
      <TabScreen title="Goals" description={DESCRIPTION}>
        <View className="gap-4">
          <Text className="type-activity font-sans-semibold text-ink">No goals yet.</Text>
          <Chip tone={ChipTone.ACCENT} icon="plus" onPress={openNewGoal} accessibilityLabel="New goal">
            New goal
          </Chip>
        </View>
      </TabScreen>
    );
  }

  const { active, someday } = splitGoals(goals);
  const activeMilestones = active.flatMap((goal) => goal.milestones);
  return (
    <TabScreen title="Goals" description={DESCRIPTION}>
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
    </TabScreen>
  );
}
