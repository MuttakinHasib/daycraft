import { router } from 'expo-router';

/** Opens Goal detail over the Goals list. */
export function openGoal(id: string) {
  router.push({ pathname: '/goals/[id]', params: { id } });
}
