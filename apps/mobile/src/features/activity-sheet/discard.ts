import { ActionSheetIOS, Alert, Platform } from 'react-native';

/**
 * Asks before dropping unsaved changes; Discard runs `onDiscard` (the sheet's leaving flag). Any
 * dismissal that keeps the changes — Keep editing, an Android outside tap or back press — runs
 * `onCancelled`, so a caller that moved the UI aside can put it back.
 */
export function confirmDiscard(onDiscard: () => void, onCancelled?: () => void) {
  const message = 'You have unsaved changes.';
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { message, options: ['Discard changes', 'Keep editing'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
      (index) => {
        if (index === 0) onDiscard();
        else onCancelled?.();
      },
    );
    return;
  }
  Alert.alert(
    '',
    message,
    [
      { text: 'Keep editing', style: 'cancel', onPress: onCancelled },
      { text: 'Discard changes', style: 'destructive', onPress: onDiscard },
    ],
    { cancelable: true, onDismiss: onCancelled },
  );
}
