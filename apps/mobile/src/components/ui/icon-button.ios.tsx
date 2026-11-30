import { TOUCH_TARGET } from '@daycraft/design-tokens';
import { Button, Host, Image, Menu, Section } from '@expo/ui/swift-ui';
import {
  accessibilityLabel as nativeLabel,
  buttonBorderShape,
  buttonStyle,
  contentShape,
  controlSize,
  disabled as nativeDisabled,
  frame,
  glassEffect,
  labelStyle,
  menuIndicator,
  menuStyle,
  shapes,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { Pressable, View } from 'react-native';

import { scaled } from '@/lib/scale';
import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { DrawnIconButton } from './drawn-icon-button';
import { IconButtonSize, type IconButtonProps } from './icon-button-types';
import { GLASS_AVAILABLE, nativeButtonStyle } from './native-glass';
import { MENU_SYMBOLS, SF_SYMBOLS } from './sf-symbols';

// The large button is a touch target, so it keeps its size on every phone.
const SIZE_PX = { sm: scaled(32), lg: TOUCH_TARGET } as const;
const SYMBOL_PX = { sm: scaled(15), lg: scaled(18) } as const;

/**
 * The system glass button sizes itself to its symbol, so the glass is a fixed frame on a plain button.
 * SwiftUI takes the touch, so the glass shows the native press effect.
 */
export function IconButton(props: IconButtonProps) {
  const { icon, accessibilityLabel, onPress, size = IconButtonSize.SM, prominent = false, disabled = false } = props;
  const { menu, touchOnTop = false, solid = false } = props;
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const symbol = SF_SYMBOLS[icon];
  if (!symbol || (solid && !menu)) return <DrawnIconButton {...props} />;
  const px = SIZE_PX[size];
  // Before the pre-26 branch: a menu button has to open its menu on every iOS version.
  if (menu) {
    const groups = [
      menu.items.filter((item) => !item.destructive),
      menu.items.filter((item) => item.destructive),
    ].filter((items) => items.length > 0);
    return (
      <View style={{ width: px, height: px }} className="items-center justify-center">
        <Host matchContents colorScheme={scheme}>
          <Menu
            // Drawn glass again: a menu's own glass label comes out smaller.
            label={
              <Image
                systemName={symbol}
                size={SYMBOL_PX[size]}
                color={colors.ink}
                modifiers={[
                  frame({ width: px, height: px }),
                  GLASS_AVAILABLE
                    ? glassEffect({ glass: { variant: 'regular', interactive: true }, shape: 'circle' })
                    : nativeButtonStyle(),
                ]}
              />
            }
            modifiers={[
              menuStyle('button'),
              buttonStyle('plain'),
              menuIndicator('hidden'),
              nativeLabel(accessibilityLabel),
            ]}
          >
            {groups.map((items, index) => (
              <Section key={items[0]?.label} title={index === 0 ? menu.title : undefined}>
                {items.map((item) => (
                  <Button
                    key={item.label}
                    label={item.label}
                    systemImage={MENU_SYMBOLS[item.icon]}
                    role={item.destructive ? 'destructive' : undefined}
                    onPress={item.onPress}
                    modifiers={[nativeDisabled(item.disabled ?? false)]}
                  />
                ))}
              </Section>
            ))}
          </Menu>
        </Host>
      </View>
    );
  }
  if (!GLASS_AVAILABLE) {
    return (
      <View style={{ width: px, height: px }} className="items-center justify-center">
        <Host matchContents colorScheme={scheme}>
          <Button
            label={accessibilityLabel}
            systemImage={symbol}
            onPress={onPress}
            modifiers={[
              labelStyle('iconOnly'),
              prominent ? buttonStyle('borderedProminent') : nativeButtonStyle(),
              buttonBorderShape('circle'),
              controlSize(size === IconButtonSize.LG ? 'large' : 'regular'),
              tint(prominent ? colors.accent : colors.ink),
              nativeDisabled(disabled),
            ]}
          />
        </Host>
      </View>
    );
  }
  const filled = prominent && !disabled;
  const idle = disabled ? colors['ink-subtle'] : colors.ink;
  const glassCircle = [
    frame({ width: px, height: px }),
    glassEffect({
      glass: { variant: 'regular', interactive: !disabled && !touchOnTop, tint: filled ? colors.accent : undefined },
      shape: 'circle',
    }),
  ];
  const symbolImage = (modifiers: typeof glassCircle) => (
    <Image
      systemName={symbol}
      size={SYMBOL_PX[size]}
      color={filled ? colors['on-accent'] : idle}
      modifiers={modifiers}
    />
  );
  if (touchOnTop) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={(TOUCH_TARGET - px) / 2}
        onPress={onPress}
        style={{ width: px, height: px }}
        className="rounded-full active:opacity-70"
      >
        {/* The Pressable carries the accessibility, so the drawn symbol hides from it. */}
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Host matchContents colorScheme={scheme}>
            {symbolImage(glassCircle)}
          </Host>
        </View>
      </Pressable>
    );
  }
  // The label is the touch area: it grows past the glass, and the offset keeps the layout size.
  const reach = Math.max(px, TOUCH_TARGET);
  const outset = (reach - px) / 2;
  return (
    <View style={{ width: px, height: px }}>
      <View style={{ position: 'absolute', top: -outset, left: -outset }}>
        <Host matchContents colorScheme={scheme}>
          <Button
            onPress={onPress}
            modifiers={[buttonStyle('plain'), nativeDisabled(disabled), nativeLabel(accessibilityLabel)]}
          >
            {symbolImage([
              ...glassCircle,
              frame({ width: reach, height: reach }),
              contentShape(outset > 0 ? shapes.rectangle() : shapes.circle()),
            ])}
          </Button>
        </Host>
      </View>
    </View>
  );
}
