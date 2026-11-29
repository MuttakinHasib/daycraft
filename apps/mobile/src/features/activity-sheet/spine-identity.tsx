import type { ActivityColor, IconName } from '@daycraft/domain';
import { TextInput, View } from 'react-native';

import { colorValue, Icon, inkClassOn, ONE_LINE_FIELD } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

interface IdentityRowProps {
  hue: ActivityColor;
  icon: IconName;
  title: string;
  /** What the empty title field asks for. */
  placeholder: string;
  onChangeTitle: (title: string) => void;
}

/** The identity row on the spine: the hue tile and icon beside the name — the live preview of what is being made. */
export function IdentityRow({ hue, icon, title, placeholder, onChangeTitle }: IdentityRowProps) {
  const colors = useThemeColors();
  return (
    <View className="h-14 flex-row items-center gap-3 rounded-field bg-sunken pl-2 pr-4">
      <View style={{ backgroundColor: colorValue(hue) }} className="size-11 items-center justify-center rounded-full">
        <Icon name={icon} size={22} colorClassName={inkClassOn(hue)} />
      </View>
      <TextInput
        accessibilityLabel="Title"
        value={title}
        onChangeText={onChangeTitle}
        autoFocus={title === ''}
        placeholder={placeholder}
        placeholderTextColor={colors['ink-subtle']}
        returnKeyType="done"
        style={ONE_LINE_FIELD}
        className="h-full min-w-0 flex-1 type-activity font-sans-semibold text-ink"
      />
    </View>
  );
}
