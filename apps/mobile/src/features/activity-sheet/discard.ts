import { ActionSheetIOS, Alert, Platform } from 'react-native';

/** Asks before dropping unsaved changes; Discard runs `onDiscard` (the sheet's leaving flag). */
export function confirmDiscard(onDiscard: () => void) {
  const message = 'You have unsaved changes.';
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { message, options: ['Discard changes', 'Keep editing'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
      (index) => index === 0 && onDiscard(),
    );
    return;
  }
  Alert.alert('', message, [
    { text: 'Keep editing', style: 'cancel' },
    { text: 'Discard changes', style: 'destructive', onPress: onDiscard },
  ]);
}
