import type { ActivityColor, IconName } from '@daycraft/domain';
import { TextInput, View } from 'react-native';

import { asOneParagraph, colorValue, Icon, inkClassOn } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

interface IdentityRowProps {
  hue: ActivityColor;
  icon: IconName;
  title: string;
  /** What the empty title field asks for. */
  placeholder: string;
  /** What VoiceOver calls the field. */
  fieldLabel?: string;
  onChangeTitle: (title: string) => void;
}

/** The identity row on the spine: the hue tile and icon beside the name — the live preview of what is being made. */
export function IdentityRow(props: IdentityRowProps) {
  const { hue, icon, title, placeholder, fieldLabel = 'Title', onChangeTitle } = props;
  const colors = useThemeColors();
  return (
    <View className="min-h-14 flex-row items-center gap-3 rounded-field bg-sunken pl-2 pr-4">
      <View style={{ backgroundColor: colorValue(hue) }} className="size-11 items-center justify-center rounded-full">
        <Icon name={icon} size={22} colorClassName={inkClassOn(hue)} />
      </View>
      <TextInput
        accessibilityLabel={fieldLabel}
        value={title}
        onChangeText={(text) => onChangeTitle(asOneParagraph(text))}
        // Wraps instead of crowding a long title into the tile, and grows the tile with it.
        multiline
        scrollEnabled={false}
        submitBehavior="blurAndSubmit"
        autoFocus={title === ''}
        placeholder={placeholder}
        placeholderTextColor={colors['ink-subtle']}
        returnKeyType="done"
        className="min-w-0 flex-1 pt-3.75 pb-4.25 type-activity font-sans-semibold text-ink"
      />
    </View>
  );
}
