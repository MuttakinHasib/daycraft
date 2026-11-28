import type { ActivityColor, IconName } from '@daycraft/domain';
import { TextInput, View } from 'react-native';

import { colorValue, Icon, inkClassOn } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

// iOS draws a single-line field's text below center when it has a line height; 0 leaves the font's own.
const ONE_LINE_FIELD = { lineHeight: 0 };

interface IdentityRowProps {
  hue: ActivityColor;
  icon: IconName;
  title: string;
  onChangeTitle: (title: string) => void;
}

/** The identity row on the spine: the hue tile and icon beside the name — the live preview of what is being made. */
export function IdentityRow({ hue, icon, title, onChangeTitle }: IdentityRowProps) {
  const colors = useThemeColors();
  return (
    <View className="h-13 flex-row items-center gap-2.5 rounded-field bg-sunken p-1 pr-4">
      <View style={{ backgroundColor: colorValue(hue) }} className="size-11 items-center justify-center rounded-tile">
        <Icon name={icon} size={22} colorClassName={inkClassOn(hue)} />
      </View>
      <TextInput
        accessibilityLabel="Title"
        value={title}
        onChangeText={onChangeTitle}
        autoFocus={title === ''}
        placeholder="What do you want to do?"
        placeholderTextColor={colors['ink-subtle']}
        returnKeyType="done"
        style={ONE_LINE_FIELD}
        className="h-full min-w-0 flex-1 type-activity font-sans-semibold text-ink"
      />
    </View>
  );
}
