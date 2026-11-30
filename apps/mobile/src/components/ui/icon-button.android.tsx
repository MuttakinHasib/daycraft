import { TOUCH_TARGET } from '@daycraft/design-tokens';
import { DropdownMenu, DropdownMenuItem, Host, Text } from '@expo/ui/jetpack-compose';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { scaled, scaledSlop } from '@/lib/scale';
import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { DrawnGlass } from './drawn-glass';
import { DrawnIconButton } from './drawn-icon-button';
import { Icon } from './icon';
import { IconButtonSize, type IconButtonProps } from './icon-button-types';

// The large button is a touch target, so it keeps its size on every phone.
const SIZE_DP = { sm: scaled(32), lg: TOUCH_TARGET } as const;

/** The drawn Liquid Glass circle (ADR-0010). With a `menu`, a tap opens a Material 3 dropdown. */
export function IconButton(props: IconButtonProps) {
  const { icon, accessibilityLabel, onPress, size = IconButtonSize.SM, prominent = false, disabled = false } = props;
  const { menu, solid = false } = props;
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const [open, setOpen] = useState(false);
  const px = SIZE_DP[size];
  const filled = prominent && !disabled;
  if (solid && !menu) return <DrawnIconButton {...props} />;
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={size === IconButtonSize.SM ? scaledSlop(32, 6) : 0}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={menu ? () => setOpen(true) : onPress}
      style={({ pressed }) => ({ width: px, height: px, transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <DrawnGlass
        radius="full"
        veilColor={filled ? colors.accent : undefined}
        className="size-full items-center justify-center"
      >
        <Icon
          name={icon}
          size={size === IconButtonSize.LG ? 18 : 16}
          colorClassName={cn({
            'text-on-accent': filled,
            'text-ink': !filled && !disabled,
            'text-ink-subtle': disabled,
          })}
        />
      </DrawnGlass>
    </Pressable>
  );
  if (!menu) return button;
  return (
    <View>
      {button}
      <Host colorScheme={scheme} matchContents>
        <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)} color={colors.elevated}>
          <DropdownMenu.Items>
            {menu.title ? (
              <DropdownMenuItem enabled={false}>
                <DropdownMenuItem.Text>
                  <Text style={{ fontFamily: 'Onest-Regular', fontSize: 13 }}>{menu.title}</Text>
                </DropdownMenuItem.Text>
              </DropdownMenuItem>
            ) : null}
            {menu.items.map((item) => (
              <DropdownMenuItem
                key={item.label}
                enabled={!item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onPress();
                }}
                elementColors={item.destructive ? { textColor: colors.danger } : undefined}
              >
                <DropdownMenuItem.Text>
                  <Text style={{ fontFamily: 'Onest-Regular', fontSize: 16 }}>{item.label}</Text>
                </DropdownMenuItem.Text>
              </DropdownMenuItem>
            ))}
          </DropdownMenu.Items>
        </DropdownMenu>
      </Host>
    </View>
  );
}
