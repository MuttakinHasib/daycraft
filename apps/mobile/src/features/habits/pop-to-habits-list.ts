import type { useNavigationContainerRef } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';

import { TabRoute } from '@/components/ui';

/** The parts of a navigation state read here. */
interface StackState {
  key?: string;
  index?: number;
  routes: readonly { name: string; state?: unknown }[];
}

/** The Habits tab's own stack, wherever it sits in the tree; absent until the tab has been opened. */
function habitsStackIn(state: StackState): StackState | undefined {
  for (const route of state.routes) {
    const child = route.state as StackState | undefined;
    if (!child) continue;
    const found = route.name === TabRoute.HABITS ? child : habitsStackIn(child);
    if (found) return found;
  }
  return undefined;
}

/**
 * Closes a Habit detail left open in the Habits tab, whichever tab is in front. Going to the tab does not do this:
 * with the tabs in front, `navigate('/habits')` pushes a second list over the detail, and `dismissTo` only pops
 * when the Habits tab is already the one showing. So this pops the tab's own stack, before going there.
 */
export function popToHabitsList(navigation: ReturnType<typeof useNavigationContainerRef>) {
  const stack = habitsStackIn(navigation.getRootState());
  // A stack with only the list has nothing to pop, and the action would go unhandled.
  if (!stack?.index) return;
  navigation.dispatch({ ...StackActions.popToTop(), target: stack.key });
}
