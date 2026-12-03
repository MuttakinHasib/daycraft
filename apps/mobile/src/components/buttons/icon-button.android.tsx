import { TOUCH_TARGET } from '@daycraft/design-tokens';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { scaled, scaledSlop } from '@/lib/scale';
import { useThemeColors } from '@/theme/app-theme';

import { DrawnGlass } from '@/components/glass/drawn-glass';
import { DrawnIconButton } from './drawn-icon-button';
import { Icon } from '@/components/display/icon';
import { IconButtonSize, type IconButtonProps } from './icon-button-types';
import { PopoverMenu, type MenuAnchor } from '@/components/feedback/popover-menu.android';

// The large button is a touch target, so it keeps its size on every phone.
const SIZE_DP = { sm: scaled(32), lg: TOUCH_TARGET } as const;

/** The drawn Liquid Glass circle (ADR-0010). With a `menu`, a tap opens Daycraft's popover menu. */
export function IconButton(props: IconButtonProps) {
  const { icon, accessibilityLabel, onPress, size = IconButtonSize.SM, prominent = false, disabled = false } = props;
  const { menu, solid = false } = props;
  const colors = useThemeColors();
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  // Set while the menu is open: where the button is, measured as it was pressed.
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  // `measure`, not `measureInWindow`: on Android the latter leaves the status bar out, and the menu draws over it.
  const openMenu = () =>
    anchorRef.current?.measure((_x, _y, width, height, pageX, pageY) =>
      setAnchor({ x: pageX, y: pageY, width, height }),
    );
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
      onPress={menu ? openMenu : onPress}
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
    // Kept in the view tree for `measure`, which places the menu.
    <View ref={anchorRef} collapsable={false}>
      {button}
      {anchor && <PopoverMenu menu={menu} anchor={anchor} onClose={() => setAnchor(null)} />}
    </View>
  );
}
