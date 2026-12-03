import { GlassEffectContainer, Host, HStack, Image, Text } from '@expo/ui/swift-ui';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { dynamicTypeSize, font, foregroundStyle, frame, glassEffect, lineLimit, minimumScaleFactor } from '@expo/ui/swift-ui/modifiers';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { DrawnButtonGroup } from './drawn-button-group';
import type { ButtonGroupProps, GroupButton } from './button-group-types';
import { GLASS_AVAILABLE } from '@/components/glass/native-glass';
import { SF_SYMBOLS } from '@/components/display/sf-symbols';

const SIZE = 44;
const TEXT_WIDTH = 84;
// Separate pieces of glass at rest; while one is pressed they flow into one, as the system's toolbar buttons do.
const GAP = 8;
const MERGE_DISTANCE = 16;
// iOS 26 draws a form sheet at about 96% of its size, so a 44pt button lands as 42. 2pt of slop on each side makes
// the target 46, which is 44 on screen, and the 8pt gap keeps the two targets apart.
const TOUCH_SLOP = 2;
// Interactive glass: the rim and pressed look of the system's glass buttons (a plain glass button cannot
// participate in the container's merge, so the pieces are drawn glass that behaves like buttons).
const GLASS = { glass: { variant: 'regular' as const, interactive: true } };

const widthOf = (button: GroupButton) => ('icon' in button ? SIZE : TEXT_WIDTH);

/**
 * Buttons side by side in a sheet header (Today ×, ‹ › ×), each its own piece of interactive Liquid Glass; a
 * press joins them. The glass only draws; React Native tap targets of the same size sit on top, because native
 * taps inside a form sheet's own gesture area can fall through to the content below.
 */
export function ButtonGroup(props: ButtonGroupProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const [pressed, setPressed] = useState(false);
  if (!GLASS_AVAILABLE) return <DrawnButtonGroup {...props} />;
  const { buttons } = props;
  return (
    <View>
      {/* The glass only draws; the tap targets below carry the accessibility, so the drawn buttons hide. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Host colorScheme={scheme} matchContents>
          <GlassEffectContainer spacing={pressed ? MERGE_DISTANCE : 0}>
            <HStack spacing={GAP}>
              {buttons.map((button) =>
                'icon' in button ? (
                  <Image
                    key={button.accessibilityLabel}
                    systemName={SF_SYMBOLS[button.icon] ?? 'circle'}
                    size={18}
                    color={colors.ink}
                    modifiers={[frame({ width: SIZE, height: SIZE }), glassEffect({ ...GLASS, shape: 'circle' })]}
                  />
                ) : (
                  <Text
                    key={button.label}
                    modifiers={[
                      font({ family: 'Onest-SemiBold', size: 17 }),
                      foregroundStyle(colors.ink),
                      // The capsule is a fixed width in a header row, so its label stops growing early.
                      dynamicTypeSize({ max: 'xxLarge' }),
                      lineLimit(1),
                      minimumScaleFactor(0.6),
                      frame({ width: TEXT_WIDTH, height: SIZE }),
                      glassEffect({ ...GLASS, shape: 'capsule' }),
                    ]}
                  >
                    {button.label}
                  </Text>
                ),
              )}
            </HStack>
          </GlassEffectContainer>
        </Host>
      </View>
      <View style={{ gap: GAP }} className="absolute inset-0 flex-row">
        {buttons.map((button) => (
          <Pressable
            key={'icon' in button ? button.accessibilityLabel : button.label}
            accessibilityRole="button"
            accessibilityLabel={'icon' in button ? button.accessibilityLabel : button.label}
            onPress={button.onPress}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            hitSlop={TOUCH_SLOP}
            style={{ width: widthOf(button), height: SIZE }}
            className="rounded-full active:bg-ink/8"
          />
        ))}
      </View>
    </View>
  );
}
