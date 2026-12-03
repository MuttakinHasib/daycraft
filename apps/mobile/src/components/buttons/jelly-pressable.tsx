import { durations, jellyScale, springs } from '@daycraft/design-tokens';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

// Long enough for a scroll that starts on the control to take the touch before it swells.
const PRESS_DELAY = 60;

type JellyPressableProps = Omit<PressableProps, 'children' | 'style'> & { children: ReactNode };

/**
 * A button that moves like the system's interactive glass: it swells while held, and wobbles back like jelly. A tap
 * too quick to be seen swelling still swells before it wobbles. It stays still with Reduce Motion on.
 */
export function JellyPressable({ children, onPressIn, onPressOut, onPress, ...props }: JellyPressableProps) {
  const reducedMotion = useReducedMotion();
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: scaleX.get() }, { scaleY: scaleY.get() }] }));
  const swell = () => withTiming(jellyScale, { duration: durations.press });
  return (
    <Pressable
      {...props}
      unstable_pressDelay={PRESS_DELAY}
      onPressIn={(event) => {
        if (!reducedMotion) {
          scaleX.set(swell());
          scaleY.set(swell());
        }
        onPressIn?.(event);
      }}
      // Also runs when a scroll takes the touch over, so it only settles back.
      onPressOut={(event) => {
        if (!reducedMotion) {
          scaleX.set(withSpring(1, springs.jellyWide));
          scaleY.set(withSpring(1, springs.jellyTall));
        }
        onPressOut?.(event);
      }}
      // Runs after onPressOut, for a tap alone: swell the rest of the way first, so a quick tap bounces fully.
      onPress={(event) => {
        if (!reducedMotion) {
          scaleX.set(withSequence(swell(), withSpring(1, springs.jellyWide)));
          scaleY.set(withSequence(swell(), withSpring(1, springs.jellyTall)));
        }
        onPress?.(event);
      }}
    >
      <Animated.View style={style}>{children}</Animated.View>
    </Pressable>
  );
}
