import { ActivityKind, todayISO, type ActivityInput } from '@daycraft/domain';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { activityRepository } from '@/data/activity-store';
import { ActivitySheet } from '@/features/activity-sheet/activity-sheet';
import { TaskSheet } from '@/features/activity-sheet/task-sheet';

/**
 * The activity sheet for an existing activity, open and ready to edit: tasks on the v3 sheet (the
 * same one that creates them), every other kind still on the previous sheet until its own pass.
 */
export default function ActivityRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [setup] = useState(() => {
    const activity = activityRepository.readActivity(id);
    if (!activity) return null;
    const { id: _id, ...fields } = activity;
    const initial: ActivityInput = fields;
    return {
      initial,
      today: todayISO(new Date()),
      task: activity.kind === ActivityKind.TASK,
    };
  });
  if (!setup) return <View className="flex-1 bg-surface" />;
  return setup.task ? (
    <TaskSheet initial={setup.initial} today={setup.today} activityId={id} />
  ) : (
    <ActivitySheet initial={setup.initial} activityId={id} today={setup.today} />
  );
}
