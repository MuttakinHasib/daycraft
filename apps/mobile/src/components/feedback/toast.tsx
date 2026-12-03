import { durations, easing } from '@daycraft/design-tokens';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut } from 'react-native-reanimated';
import { FullWindowOverlay } from 'react-native-screens';

import { scaledSlop } from '@/lib/scale';

import { Icon } from '@/components/display/icon';

// A toast answers an action: one at a time, above the tab bar, gone after 2.4 seconds (interaction patterns).
const VISIBLE_MS = 2400;
// The tab bar sits 24 from the bottom and is 60 tall; the toast floats 20 above it.
const TOAST_BOTTOM = 104;

/** One action a toast can carry, such as **Replay** after onboarding. */
export interface ToastAction {
  label: string;
  onPress: () => void;
}

type ShowToast = (message: string, action?: ToastAction) => void;

interface ToastProviderProps {
  children: ReactNode;
}

interface ToastState {
  id: number;
  message: string;
  action?: ToastAction;
}

const ToastContext = createContext<ShowToast | null>(null);

const enter = FadeIn.duration(durations.toastIn).easing(Easing.bezier(...easing.snap));

/** Shows a toast. Each call replaces the toast on screen. */
export function useToast(): ShowToast {
  const show = use(ToastContext);
  if (!show) throw new Error('useToast must be used inside <ToastProvider>.');
  return show;
}

// iOS shows native form sheets above the app, so the toast renders in a full-window overlay to stay on top.
function Overlay({ children }: ToastProviderProps) {
  if (Platform.OS === 'ios') return <FullWindowOverlay>{children}</FullWindowOverlay>;
  return children;
}

/** The one app-wide toast host. */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextId = useRef(0);

  const show: ShowToast = (message, action) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message, action });
    // The one announcement: queued, so it waits for whatever the screen reader is saying (polite).
    AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      {toast && (
        <Overlay>
          <View
            pointerEvents={toast.action ? 'box-none' : 'none'}
            style={{ bottom: TOAST_BOTTOM }}
            className="absolute inset-x-5 items-center"
          >
            <Animated.View
              key={toast.id}
              entering={enter}
              exiting={FadeOut.duration(durations.press)}
              className="min-h-10 max-w-full flex-row items-center gap-2 rounded-full bg-ink px-4 py-2 shadow-float"
            >
              <Icon name="check" size={15} strokeWidth={2.8} colorClassName="text-canvas" />
              <Text numberOfLines={2} className="shrink type-body-sm font-sans-semibold text-canvas">
                {toast.message}
              </Text>
              {toast.action && (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={scaledSlop(28, 10)}
                  onPress={() => {
                    setToast(null);
                    toast.action?.onPress();
                  }}
                  className="-mr-2 ml-1 min-h-7 justify-center rounded-full bg-accent px-3 py-1 active:opacity-85"
                >
                  <Text className="type-control font-sans-semibold text-on-accent">{toast.action.label}</Text>
                </Pressable>
              )}
            </Animated.View>
          </View>
        </Overlay>
      )}
    </ToastContext>
  );
}
