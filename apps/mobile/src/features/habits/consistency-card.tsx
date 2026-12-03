import { allHabitsHeatmap, bestStreak, bestStreakLine, earliestCreatedDate, type ISODate } from '@daycraft/domain';
import { View } from 'react-native';

import { SectionLabel } from '@/components';
import { useAllHabits, useCheckInsFrom } from '@/data/habits/habit-store';
import { useThemeColors } from '@/theme/app-theme';

import { HeatmapCard } from './heatmap-card';

interface ConsistencyCardProps {
  today: ISODate;
}

/**
 * All habits together, whatever day the tab shows: their heatmap, deleted habits included on the dates they
 * existed, and the Best streak among the live ones. Nothing at all until a habit has existed on some day.
 */
export function ConsistencyCard({ today }: ConsistencyCardProps) {
  const colors = useThemeColors();
  const habits = useAllHabits();
  // One read of the whole history: no check-in is older than the first habit.
  const history = { checkIns: useCheckInsFrom(earliestCreatedDate(habits) ?? today), today };
  const heatmap = allHabitsHeatmap(habits, history);
  if (!heatmap) return null;
  const best = bestStreak(habits, history);
  return (
    <View className="gap-2">
      <SectionLabel>Consistency</SectionLabel>
      <HeatmapCard heatmap={heatmap} color={colors.success} footnote={best ? bestStreakLine(best) : undefined} />
    </View>
  );
}
