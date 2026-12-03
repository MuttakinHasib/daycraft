import { Button, Host } from '@expo/ui/swift-ui';
import { buttonBorderShape, controlSize, dynamicTypeSize, font, lineLimit, tint } from '@expo/ui/swift-ui/modifiers';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { IconButtonSize } from './icon-button-types';
import { nativeButtonStyle } from '@/components/glass/native-glass';
import type { TextButtonProps } from './text-button-types';

/** A small text button, such as Today: the native iOS glass capsule, in Onest. */
export function TextButton({ label, onPress, size = IconButtonSize.SM }: TextButtonProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  return (
    <Host colorScheme={scheme} matchContents>
      <Button
        label={label}
        onPress={onPress}
        modifiers={[
          nativeButtonStyle(),
          buttonBorderShape('capsule'),
          controlSize(size === IconButtonSize.LG ? 'large' : 'regular'),
          font({ family: 'Onest-SemiBold', size: 15 }),
          tint(colors.ink),
          // It shares a header row with a title, so its label stops growing early.
          dynamicTypeSize({ max: 'xxLarge' }),
          lineLimit(1),
        ]}
      />
    </Host>
  );
}
