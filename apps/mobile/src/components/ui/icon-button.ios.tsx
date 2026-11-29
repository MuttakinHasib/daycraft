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
import { View } from 'react-native';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { DrawnIconButton } from './drawn-icon-button';
import { IconButtonSize, type IconButtonProps } from './icon-button-types';
import { GLASS_AVAILABLE, nativeButtonStyle } from './native-glass';
import { MENU_SYMBOLS, SF_SYMBOLS } from './sf-symbols';

const SIZE_PX = { sm: 32, lg: 44 } as const;
const SYMBOL_PX = { sm: 15, lg: 18 } as const;

/**
 * A round icon-only button: an interactive Liquid Glass circle of a fixed size. The system glass button sizes
 * itself to its symbol, so a flat one (minus) came out smaller than its neighbour; the glass is drawn at a
 * fixed frame instead, as the label of a plain SwiftUI button. SwiftUI takes the touch, so the glass answers
 * a press the way the system's own buttons do.
 */
export function IconButton(props: IconButtonProps) {
  const { icon, accessibilityLabel, onPress, size = IconButtonSize.SM, prominent = false, disabled = false } = props;
  const { menu } = props;
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const symbol = SF_SYMBOLS[icon];
  if (!symbol) return <DrawnIconButton {...props} />;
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
            // The same drawn glass circle as the plain button: a menu's own glass label comes out smaller.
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
  return (
    <View style={{ width: px, height: px }}>
      <Host matchContents colorScheme={scheme}>
        <Button
          onPress={onPress}
          modifiers={[buttonStyle('plain'), nativeDisabled(disabled), nativeLabel(accessibilityLabel)]}
        >
          <Image
            systemName={symbol}
            size={SYMBOL_PX[size]}
            color={filled ? colors['on-accent'] : idle}
            modifiers={[
              frame({ width: px, height: px }),
              contentShape(shapes.circle()),
              glassEffect({
                glass: { variant: 'regular', interactive: !disabled, tint: filled ? colors.accent : undefined },
                shape: 'circle',
              }),
            ]}
          />
        </Button>
      </Host>
    </View>
  );
}
