import { durations, glass, radii, shadows } from '@daycraft/design-tokens';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { cn } from '@/lib/cn';
import { useColorScheme } from '@/theme/app-theme';

import { GlassSurface } from '@/components/glass/glass-surface';
import { APP_GLASS_TARGET } from '@/components/glass/glass-targets';
import { Icon } from '@/components/display/icon';
import type { IconButtonMenu, IconButtonMenuItem } from '@/components/buttons/icon-button-types';

const WIDTH = 250;
// The space between the button and the menu that opens under it.
const GAP = 8;

const enter = ZoomIn.duration(durations.press).withInitialValues({ transform: [{ scale: 0.9 }] });

/** Where the button that opened the menu sits in the window. */
export interface MenuAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PopoverMenuProps {
  menu: IconButtonMenu;
  anchor: MenuAnchor;
  onClose: () => void;
}

interface MenuRowProps {
  item: IconButtonMenuItem;
  onPress: () => void;
}

function MenuRow({ item, onPress }: MenuRowProps) {
  const { label, subtitle, icon, destructive = false, disabled = false } = item;
  const tone = cn({ 'text-danger': destructive, 'text-ink': !destructive });
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-3 px-4 py-2 active:bg-ink/8 disabled:opacity-40"
    >
      <Icon name={icon} size={18} colorClassName={tone} />
      <View className="min-w-0 flex-1">
        <Text className={cn('type-body', tone)}>{label}</Text>
        {subtitle ? <Text className="type-meta text-ink-muted">{subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}

/**
 * A header button's menu, drawn like the iOS one: a rounded card that opens under the button, lined up with its
 * outer edge, with destructive items in their own group at the end. A tap outside or the back button closes it.
 */
export function PopoverMenu({ menu, anchor, onClose }: PopoverMenuProps) {
  const { width } = useWindowDimensions();
  const scheme = useColorScheme();
  const onLeft = anchor.x + anchor.width / 2 < width / 2;
  const side = onLeft ? { left: anchor.x } : { right: width - anchor.x - anchor.width };
  const groups = [menu.items.filter((item) => !item.destructive), menu.items.filter((item) => item.destructive)].filter(
    (items) => items.length > 0,
  );
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} className="flex-1" />
      <Animated.View
        accessibilityViewIsModal
        accessibilityRole="menu"
        entering={enter}
        style={{
          ...side,
          top: anchor.y + anchor.height + GAP,
          width: WIDTH,
          borderRadius: radii.panel.px,
          boxShadow: shadows.lift,
          overflow: 'hidden',
          transformOrigin: onLeft ? 'top left' : 'top right',
        }}
        className="absolute py-1.5"
      >
        <GlassSurface
          behind={APP_GLASS_TARGET}
          radius={radii.panel.px}
          veilOpacity={glass.overlayVeilOpacity[scheme]}
        />
        {menu.title ? <Text className="px-4 pt-2 pb-2.5 type-meta text-ink-muted">{menu.title}</Text> : null}
        {groups.map((items, index) => (
          <View key={items[0]?.label} className={cn({ 'border-t border-line': index > 0 || Boolean(menu.title) })}>
            {items.map((item) => (
              <MenuRow
                key={item.label}
                item={item}
                onPress={() => {
                  onClose();
                  item.onPress();
                }}
              />
            ))}
          </View>
        ))}
      </Animated.View>
    </Modal>
  );
}
