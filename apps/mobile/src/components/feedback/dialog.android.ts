import { pushDialog } from './dialog-store';
import type { DialogRequest } from './dialog-types';

/** Android's system dialog can't follow the design, so `DialogHost` draws this one. */
export function showDialog(request: DialogRequest) {
  pushDialog(request);
}
