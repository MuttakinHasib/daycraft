import type { ISODate } from '@daycraft/domain';
import { router } from 'expo-router';

import { selectDate } from './plan-state';

/** Selects a date in Plan and switches to the Plan tab: where a date picked on another tab leads. */
export function showOnPlan(date: ISODate) {
  selectDate(date);
  router.navigate('/');
}
