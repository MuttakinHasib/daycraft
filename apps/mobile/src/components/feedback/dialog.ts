import { Alert } from 'react-native';

import type { DialogRequest } from './dialog-types';

/** Asks or tells the person something in a dialog: the system's on iOS, Daycraft's own on Android. */
export function showDialog({ title = '', message, buttons, onDismiss }: DialogRequest) {
  Alert.alert(title, message, buttons ? [...buttons] : undefined, { onDismiss });
}
