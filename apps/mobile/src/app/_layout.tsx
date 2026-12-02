import {
  router,
  Stack,
  useNavigationContainerRef,
  useRootNavigationState,
  useSegments,
  type NativeStackNavigationOptions,
} from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaListener, SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';

import { glass, withOpacity } from '@daycraft/design-tokens';

import { APP_GLASS_TARGET, DialogHost, GlassBehindContext, GlassTarget, ToastProvider } from '@/components/ui';
import { MigrationsGate } from '@/data/migrations-gate';
import {
  addFocusEndResponseListener,
  clearFocusEndLaunchResponse,
  focusEndLaunchResponse,
  focusEndRoute,
} from '@/features/focus/focus-notification';
import { isSessionRunning, recoverInterruptedSession } from '@/features/focus/running-session-store';
import {
  addHabitReminderResponseListener,
  clearHabitReminderResponse,
  hasHabitReminderLaunchResponse,
} from '@/features/habits/habit-reminder-notification';
import { startHabitReminderSync } from '@/features/habits/habit-reminder-sync';
import { resetHabitsDate } from '@/features/habits/habits-date';
import { popToHabitsList } from '@/features/habits/pop-to-habits-list';
import { hasOnboarded } from '@/features/onboarding/onboarding-store';
import { AnimatedSplash } from '@/features/splash/animated-splash';
import { AppTheme, useColorScheme, useScreenStatusBarStyle, useThemeColors } from '@/theme/app-theme';

import '@/features/notifications/notification-handler';
import '@/global.css';

// Focus is full-screen, outside the tabs: the tab bar is hidden and × returns to Plan (navigation-and-modules).
const FOCUS_MODAL: NativeStackNavigationOptions = { presentation: 'fullScreenModal' };

// Launch work that must not land under the splash's first frames, where the whole tree is mounting:
// it waits out the mount flood instead of the whole animation.
const afterLaunchSettles = (work: () => void) => setTimeout(work, 400);

function RootStack() {
  const statusBarStyle = useScreenStatusBarStyle();
  const reduceMotion = useReducedMotion();
  const scheme = useColorScheme();
  // Android's create and edit sheets (and its pickers) are transparent modals over the dimmed screen, with
  // their own discard guard; iOS presents those sheets as the system's form sheet instead (nativeSheet below).
  // The route fades so the scrim stays put while the sheet slides up.
  const createSheet: NativeStackNavigationOptions = {
    presentation: 'transparentModal',
    animation: reduceMotion ? 'none' : 'fade',
  };
  const navigationKey = useRootNavigationState()?.key;
  // The first launch opens onboarding under the splash, so it is there when the splash fades.
  // Opened once per launch: the navigation state can report ready more than once.
  const onboardingOpened = useRef(false);
  useEffect(() => {
    if (!navigationKey || onboardingOpened.current || hasOnboarded()) return;
    onboardingOpened.current = true;
    router.push('/onboarding');
  }, [navigationKey]);
  // A session the last closing interrupted is saved once per launch, silently, here at open — the
  // app opens on Plan, not on Focus. RootStack sits inside MigrationsGate, so the database is ready.
  // A launch from the end notification skips this save: the stored session is left for the Focus it
  // opens below, which recovers the record into its Done state instead of Plan's silence.
  const interruptedSessionRecovered = useRef(false);
  useEffect(() => {
    if (interruptedSessionRecovered.current) return;
    interruptedSessionRecovered.current = true;
    // The SQLite write lands after the launch's first frames, not under them.
    afterLaunchSettles(() => {
      if (focusEndLaunchResponse() !== null) return;
      recoverInterruptedSession();
    });
  }, []);
  // The end notification's tap returns to Focus at its Done state (the Focus slice's ticket 07):
  // the route the notification's activity names, whose screen recovers the stored session it left
  // above and opens on the record as Done. Expo Router's documented launch handling: consume the
  // response so a later navigation never routes the same tap twice.
  const endNotificationOpened = useRef(false);
  useEffect(() => {
    if (!navigationKey || endNotificationOpened.current) return;
    const response = focusEndLaunchResponse();
    if (response === null) return;
    endNotificationOpened.current = true;
    router.navigate(focusEndRoute(response));
    clearFocusEndLaunchResponse();
  }, [navigationKey]);
  // A tap while the app is already running — backgrounded for the session's end — does not relaunch
  // it, so the launch read above never sees it: the docs' response listener routes that tap, the
  // same focus route, and navigate keeps one Focus rather than stacking a second.
  useEffect(() => {
    if (!navigationKey) return;
    return addFocusEndResponseListener((response) => {
      router.navigate(focusEndRoute(response));
      clearFocusEndLaunchResponse();
    });
  }, [navigationKey]);
  // Habit reminders are rebuilt here at launch, after every write and on each return to the app. As above,
  // MigrationsGate has the database ready. At launch the rebuild waits out the mount flood, so its reads
  // and writes never land under the splash's first frames.
  useEffect(() => {
    const settle = afterLaunchSettles(startHabitReminderSync);
    return () => clearTimeout(settle);
  }, []);
  // A habit reminder's tap opens the Habits tab's list on today, closing what is open over the tabs; a sheet with
  // unsaved changes asks first. `dismissTo` only works with something over the tabs: with the tabs in front it
  // reaches the tab navigator, which ignores it, so there `navigate` picks the tab, once any Habit detail left in
  // it is closed. With something over the tabs, `dismissTo` closes the detail too, and after a sheet's Discard it
  // is sent again.
  const segments = useSegments();
  const navigationContainer = useNavigationContainerRef();
  // Focus with its clock running is the exception: it stays in front. × drops the end alert, and closing Focus
  // from under it would also skip saving the time of leaving, so the tap leaves leaving to the person.
  const focusClockRunning = () => {
    if (segments[0] !== 'focus') return false;
    const route = navigationContainer.getCurrentRoute() as { params?: { activityId?: string } } | undefined;
    return isSessionRunning(route?.params?.activityId ?? null);
  };
  const openHabits = useEffectEvent(() => {
    if (segments[0] === '(tabs)') {
      popToHabitsList(navigationContainer);
      router.navigate('/habits');
    } else if (!focusClockRunning()) {
      router.dismissTo('/habits');
    }
    // Needed when the tab is already in front, where nothing is left to reset it.
    resetHabitsDate();
    clearHabitReminderResponse();
  });
  // The launch read covers a cold start, the listener a running app.
  useEffect(() => {
    if (!navigationKey) return;
    if (hasHabitReminderLaunchResponse()) openHabits();
    return addHabitReminderResponseListener(() => openHabits());
  }, [navigationKey]);
  const colors = useThemeColors();
  // On iOS the pickers are native form sheets sized to their content, with no grabber. Android's form sheet takes
  // vertical drags from the wheels, so there each is a transparent modal that draws its own panel (`PickerFrame`).
  const pickerSheet: NativeStackNavigationOptions =
    Platform.OS === 'android'
      ? createSheet
      : {
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: false,
          contentStyle: { backgroundColor: colors.elevated },
        };
  // The month picker is on `surface`; the sheet's own background fills the space under its grid.
  const monthPickerSheet: NativeStackNavigationOptions =
    Platform.OS === 'android' ? createSheet : { ...pickerSheet, contentStyle: { backgroundColor: colors.surface } };
  // The create and edit sheets (Activity, Habit and Goal) are the system's form sheet on iOS: UIKit slides
  // them in, dismisses them interactively and raises them above the keyboard, and their panel is the system
  // sheet material under the translucent surface veil the glass panel used. Android keeps the transparent
  // modal that draws its own panel.
  const nativeSheet: NativeStackNavigationOptions =
    Platform.OS === 'android'
      ? createSheet
      : {
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: false,
          contentStyle: { backgroundColor: withOpacity(colors.surface, glass.veil[scheme].opacity) },
        };
  return (
    <Stack
      screenOptions={{ headerShown: false, statusBarStyle }}
      // Each screen is a layer glass can blur, and knows the one under it: a sheet's panel blurs that.
      screenLayout={({ children, route, navigation }) => {
        const routes = navigation.getState().routes;
        const under = routes[routes.findIndex((other: { key: string }) => other.key === route.key) - 1]?.key;
        return (
          <GlassBehindContext value={under}>
            <GlassTarget id={route.key}>{children}</GlassTarget>
          </GlassBehindContext>
        );
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="activity/new" options={nativeSheet} />
      <Stack.Screen name="activity/[id]/index" options={nativeSheet} />
      <Stack.Screen name="habit/new" options={nativeSheet} />
      <Stack.Screen name="goal/new" options={nativeSheet} />
      <Stack.Screen name="month-picker" options={monthPickerSheet} />
      <Stack.Screen name="activity/pick-date" options={pickerSheet} />
      <Stack.Screen name="activity/pick-time" options={pickerSheet} />
      <Stack.Screen name="activity/pick-repeat" options={pickerSheet} />
      <Stack.Screen name="activity/pick-colour" options={pickerSheet} />
      <Stack.Screen name="activity/pick-icon" options={pickerSheet} />
      <Stack.Screen name="habit/pick-reminder" options={pickerSheet} />
      <Stack.Screen name="focus/index" options={FOCUS_MODAL} />
      <Stack.Screen name="focus/[activityId]" options={FOCUS_MODAL} />
      <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [dataReady, setDataReady] = useState(false);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
          <AppTheme>
            <MigrationsGate onSettled={() => setDataReady(true)}>
              <ToastProvider>
                <GlassTarget id={APP_GLASS_TARGET}>
                  <RootStack />
                </GlassTarget>
              </ToastProvider>
            </MigrationsGate>
            <DialogHost />
            <AnimatedSplash ready={dataReady} />
          </AppTheme>
        </SafeAreaListener>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
