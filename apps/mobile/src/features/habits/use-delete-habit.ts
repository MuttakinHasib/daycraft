import type { Habit } from '@daycraft/domain';

import { showDialog, useToast } from '@/components';
import type { IconButtonMenu } from '@/components/buttons/icon-button-types';
import { habitRepository } from '@/data/habits/habit-store';

/** The ⋯ menu of a saved habit. */
export function deleteHabitMenu(onPress: () => void): IconButtonMenu {
  return { items: [{ label: 'Delete habit', icon: 'trash', destructive: true, onPress }] };
}

/** Asks before deleting a habit; its check-ins are kept. `onDeleted` runs only after a confirmed delete. */
export function useDeleteHabit(): (habit: Habit, onDeleted?: () => void) => void {
  const toast = useToast();
  return (habit, onDeleted) => {
    showDialog({
      title: `Delete “${habit.name}”?`,
      message: 'This can’t be undone.',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            habitRepository.remove(habit.id);
            toast(`Deleted · ${habit.name}`);
            onDeleted?.();
          },
        },
      ],
    });
  };
}
