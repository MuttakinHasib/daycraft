import { durations, glass, radii, SemanticColor, shadows } from '@daycraft/design-tokens';
import { router } from 'expo-router';
import { use } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBehindContext } from '@/components/ui';
import { GlassSurface } from '@/components/ui/glass-surface';

import type { PickerFrameProps } from './picker-frame';

const MAX_HEIGHT = '92%';

/**
 * A picker route's bottom panel on a transparent modal. The native Android form sheet takes every vertical drag
 * to move itself, so wheels inside it can't scroll and a swipe on one closes the sheet. A tap on the dimmed
 * screen or the back button closes it.
 *
 * The bottom inset, which on Android grows to the keyboard's height, is padded here once. The content is told
 * there is none left, so nothing inside pads for it a second time.
 */
export function PickerFrame({ surface = false, children }: PickerFrameProps) {
  const insets = useSafeAreaInsets();
  const behind = use(GlassBehindContext);
  return (
    <View className="flex-1 justify-end">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={() => router.back()}
        className="absolute inset-0 bg-scrim"
      />
      <Animated.View
        accessibilityViewIsModal
        entering={SlideInDown.duration(durations.sheetUp)}
        // The corners are set here, not as a class: the animated panel drops class-based corners.
        style={{
          maxHeight: MAX_HEIGHT,
          borderTopLeftRadius: radii.sheet.px,
          borderTopRightRadius: radii.sheet.px,
          overflow: 'hidden',
          boxShadow: shadows.lift,
        }}
      >
        <GlassSurface
          behind={behind}
          radius={radii.sheet.px}
          topOnly
          veilColor={surface ? SemanticColor.SURFACE : SemanticColor.ELEVATED}
          // The month grid's dimmed days need a quieter background than the glass veil's own.
          veilOpacity={surface ? glass.denseVeilOpacity : undefined}
        />
        <View className="shrink" style={{ paddingBottom: insets.bottom }}>
          <SafeAreaInsetsContext value={{ ...insets, bottom: 0 }}>{children}</SafeAreaInsetsContext>
        </View>
      </Animated.View>
    </View>
  );
}
