import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';

import { isFocusEndNotification } from '@/features/focus/focus-notification';

/**
 * The app's single notification handler, installed by importing this file: how a notification that arrives while
 * the app runs is presented. Focus's end stays quiet while the app is in front, since its own screen already shows
 * the end. Any other, which is a habit reminder, shows as it would from the background: no screen announces it.
 */
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isFocusEnd = isFocusEndNotification(notification);
    const shown = !isFocusEnd || AppState.currentState !== 'active';
    return {
      shouldPlaySound: !isFocusEnd,
      shouldSetBadge: false,
      shouldShowBanner: shown,
      shouldShowList: shown,
    };
  },
});
