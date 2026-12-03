import { durations, glass, radii, shadows } from '@daycraft/design-tokens';
import { useSyncExternalStore } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { cn } from '@/lib/cn';
import { useColorScheme } from '@/theme/app-theme';

import { GlassSurface } from '@/components/glass/glass-surface';
import { APP_GLASS_TARGET } from '@/components/glass/glass-targets';
import { closeDialog, currentDialog, subscribeDialogs } from './dialog-store';
import { DialogButtonStyle, type DialogButton } from './dialog-types';

// The card grows from just under full size, as the system's alert does on iOS.
const enter = ZoomIn.duration(durations.fadeIn).withInitialValues({ transform: [{ scale: 0.94 }] });

const OK: readonly DialogButton[] = [{ text: 'OK' }];

/**
 * The one app-wide dialog, drawn like the iOS alert: a rounded card with capsule buttons, two side by side with
 * Cancel first, more in a column with Cancel last. The back button cancels; a tap outside does nothing.
 */
export function DialogHost() {
  const dialog = useSyncExternalStore(subscribeDialogs, currentDialog);
  const scheme = useColorScheme();
  if (!dialog) return null;
  const { title, message, buttons = OK, onDismiss } = dialog;
  const stacked = buttons.length > 2;
  const isCancel = (button: DialogButton) => button.style === DialogButtonStyle.CANCEL;
  const cancels = buttons.filter(isCancel);
  const others = buttons.filter((button) => !isCancel(button));
  const ordered = stacked ? [...others, ...cancels] : [...cancels, ...others];
  const press = (button: DialogButton) => {
    closeDialog();
    button.onPress?.();
  };
  const dismiss = () => {
    closeDialog();
    if (cancels[0]) cancels[0].onPress?.();
    else onDismiss?.();
  };
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}
    >
      <View className="flex-1 items-center justify-center bg-scrim px-10">
        <Animated.View
          accessibilityViewIsModal
          accessibilityRole="alert"
          entering={enter}
          // The corners are set here, not as a class: the animated view drops class-based corners.
          style={{ borderRadius: radii.sheet.px, boxShadow: shadows.lift, maxHeight: '80%' }}
          className="w-full gap-5 overflow-hidden p-4"
        >
          <GlassSurface
            behind={APP_GLASS_TARGET}
            radius={radii.sheet.px}
            veilOpacity={glass.overlayVeilOpacity[scheme]}
          />
          <ScrollView bounces={false} className="grow-0" contentContainerClassName="gap-2 px-2 pt-2">
            {title ? (
              <Text accessibilityRole="header" className="type-body font-sans-semibold text-ink">
                {title}
              </Text>
            ) : null}
            {message ? (
              <Text className={cn('type-body', { 'text-ink-muted': Boolean(title), 'text-ink': !title })}>
                {message}
              </Text>
            ) : null}
          </ScrollView>
          <View className={cn('gap-2', { 'flex-row': !stacked })}>
            {ordered.map((button) => {
              // The one button of a notice takes the accent.
              const only = ordered.length === 1;
              const destructive = button.style === DialogButtonStyle.DESTRUCTIVE;
              return (
                <Pressable
                  key={button.text}
                  accessibilityRole="button"
                  onPress={() => press(button)}
                  className={cn('min-h-12 items-center justify-center rounded-full px-3 py-2 active:opacity-70', {
                    'flex-1': !stacked,
                    'bg-accent': only,
                    'bg-ink/8': !only,
                  })}
                >
                  <Text
                    className={cn('text-center type-body font-sans-semibold', {
                      'text-on-accent': only,
                      'text-danger': !only && destructive,
                      'text-ink': !only && !destructive,
                    })}
                  >
                    {button.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
