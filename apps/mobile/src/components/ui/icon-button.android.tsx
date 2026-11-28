import { Pressable } from 'react-native';

import { DrawnGlass } from './drawn-glass';
import { Icon } from './icon';
import { IconButtonSize, type IconButtonProps } from './icon-button-types';

const SIZE_DP = { sm: 32, lg: 44 } as const;

/** A round icon-only button: the drawn Liquid Glass circle (ADR-0010), with the app's own icon inside. */
export function IconButton(props: IconButtonProps) {
  const { icon, accessibilityLabel, onPress, size = IconButtonSize.SM } = props;
  const px = SIZE_DP[size];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={size === IconButtonSize.SM ? 6 : 0}
      onPress={onPress}
      style={({ pressed }) => ({ width: px, height: px, transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <DrawnGlass radius="full" className="size-full items-center justify-center">
        <Icon name={icon} size={size === IconButtonSize.LG ? 18 : 16} colorClassName="text-ink" />
      </DrawnGlass>
    </Pressable>
  );
}
