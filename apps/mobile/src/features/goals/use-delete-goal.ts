import type { Goal } from '@daycraft/domain';
import { Alert } from 'react-native';

import { useToast } from '@/components/ui';
import { goalRepository } from '@/data/goal-store';

/** Asks before deleting a goal, from detail or from its sheet. `onDeleted` runs only after a confirmed delete. */
export function useDeleteGoal(): (goal: Goal, onDeleted?: () => void) => void {
  const toast = useToast();
  return (goal, onDeleted) => {
    Alert.alert(`Delete “${goal.title}”?`, 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          goalRepository.softDeleteGoal(goal.id);
          toast(`Deleted · ${goal.title}`);
          onDeleted?.();
        },
      },
    ]);
  };
}
