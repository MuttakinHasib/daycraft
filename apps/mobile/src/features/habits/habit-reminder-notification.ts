import type { HabitReminder } from '@daycraft/domain';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * The device half of habit reminders, over `expo-notifications`: the permission, what is pending and what a tap
 * answers. The domain decides which reminders should be pending (`pendingHabitReminders`). Everything here is
 * limited to the notifications this module created, which its identifier prefix marks, so Focus's stay as they are.
 */

const IDENTIFIER_PREFIX = 'habit-reminder:';

// Android delivers every scheduled notification through a channel, upserted before each use so the permission
// prompt and the delivery both find it.
const CHANNEL_ID = 'habit-reminders';
const CHANNEL_NAME = 'Habit reminders';

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: CHANNEL_NAME,
    importance: AndroidImportance.DEFAULT,
  });
}

/** One per habit and date, so scheduling it again replaces it. */
const identifierOf = ({ habitId, date }: HabitReminder) => `${IDENTIFIER_PREFIX}${habitId}:${date}`;

const isHabitReminderId = (identifier: string) => identifier.startsWith(IDENTIFIER_PREFIX);

/** Whether reminders are allowed, without asking. */
export async function habitRemindersAllowed(): Promise<boolean> {
  const settings = await Notifications.getPermissionsAsync();
  return settings.granted;
}

/** Asks for the permission when the device is still undecided; a denial is never asked over. */
export async function requestHabitReminderPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  // Android 13+ shows no prompt before a channel exists.
  await ensureChannel();
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Makes the pending habit reminders exactly these. The ones no longer wanted are cancelled first, which keeps the
 * app inside iOS's limit; the rest are scheduled over themselves, so a changed time or name takes effect. One that
 * fails, such as a time that has just passed, does not stop the others.
 */
export async function replaceHabitReminders(reminders: readonly HabitReminder[]): Promise<void> {
  const wanted = new Set(reminders.map(identifierOf));
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  for (const { identifier } of pending) {
    if (!isHabitReminderId(identifier) || wanted.has(identifier)) continue;
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (reminders.length === 0) return;
  await ensureChannel();
  for (const reminder of reminders) {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: identifierOf(reminder),
        content: { title: reminder.title, sound: true },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(reminder.fireAt),
          channelId: CHANNEL_ID,
        },
      });
    } catch (error) {
      // The next rebuild tries again. No screen is waiting on this, so the log is where it shows.
      console.warn(`Couldn’t schedule ${identifierOf(reminder)}`, error);
    }
  }
}

const isHabitReminderResponse = (response: Notifications.NotificationResponse) =>
  isHabitReminderId(response.notification.request.identifier);

/** Whether a tap on a habit reminder is waiting to be routed, as after a launch from one. */
export function hasHabitReminderLaunchResponse(): boolean {
  const response = Notifications.getLastNotificationResponse();
  return response !== null && isHabitReminderResponse(response);
}

/** Runs for a tap on a habit reminder while the app is running or in the background. Returns the unsubscribe. */
export function addHabitReminderResponseListener(handle: () => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    if (isHabitReminderResponse(response)) handle();
  });
  return () => subscription.remove();
}

/** Consumes the tap, so a later launch read cannot route it twice. */
export function clearHabitReminderResponse(): void {
  Notifications.clearLastNotificationResponse();
}
