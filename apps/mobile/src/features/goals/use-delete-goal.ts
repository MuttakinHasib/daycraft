import type { Goal } from '@daycraft/domain';

import { showDialog, useToast } from '@/components';
import type { IconButtonMenu } from '@/components/buttons/icon-button-types';
import { goalRepository } from '@/data/goals/goal-store';

/** The ⋯ menu of a saved goal, in its sheet and on its detail screen. */
export function deleteGoalMenu(onPress: () => void): IconButtonMenu {
  return { items: [{ label: 'Delete goal', icon: 'trash', destructive: true, onPress }] };
}

/** Asks before deleting a goal, from detail or from its sheet. `onDeleted` runs only after a confirmed delete. */
export function useDeleteGoal(): (goal: Goal, onDeleted?: () => void) => void {
  const toast = useToast();
  return (goal, onDeleted) => {
    showDialog({
      title: `Delete “${goal.title}”?`,
      message: 'This can’t be undone.',
      buttons: [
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
      ],
    });
  };
}
