import { iconLabel, type ActivityColor, type IconName } from '@daycraft/domain';
import { Pressable, TextInput, View } from 'react-native';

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
  /** Opens the icon picker drawer. */
  onOpenIcon: () => void;
}

/** The identity row on the spine: the icon, which opens the icon picker, beside the name. */
export function IdentityRow(props: IdentityRowProps) {
  const { hue, icon, title, placeholder, fieldLabel = 'Title', onChangeTitle, onOpenIcon } = props;
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Icon, ${iconLabel(icon)}`}
        onPress={onOpenIcon}
        style={{ backgroundColor: colorValue(hue) }}
        className="size-14 items-center justify-center rounded-full"
      >
        <Icon name={icon} size={24} colorClassName={inkClassOn(hue)} />
      </Pressable>
      <TextInput
        accessibilityLabel={fieldLabel}
        value={title}
        onChangeText={(text) => onChangeTitle(asOneParagraph(text))}
        // Wraps instead of crowding the icon, and grows the pill with it.
        multiline
        scrollEnabled={false}
        submitBehavior="blurAndSubmit"
        autoFocus={title === ''}
        placeholder={placeholder}
        placeholderTextColor={colors['ink-subtle']}
        returnKeyType="done"
        className="min-h-14 min-w-0 flex-1 rounded-full bg-card px-5 pt-3.75 pb-4.25 type-activity font-sans-semibold text-ink"
      />
    </View>
  );
}
