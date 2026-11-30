import { TextInput, View } from 'react-native';

import { ONE_LINE_FIELD, SectionLabel } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

interface LocationSectionProps {
  location: string;
  onChangeLocation: (location: string) => void;
  /** The field took focus: the sheet keeps it above the keyboard. */
  onFieldFocus: () => void;
}

/** An event's LOCATION field on the spine: a place or a link, staged into the draft. */
export function LocationSection({ location, onChangeLocation, onFieldFocus }: LocationSectionProps) {
  const colors = useThemeColors();
  return (
    <View className="gap-2">
      <SectionLabel>Location</SectionLabel>
      <View className="h-14 rounded-field bg-card px-4">
        <TextInput
          accessibilityLabel="Location"
          onFocus={onFieldFocus}
          defaultValue={location}
          onChangeText={onChangeLocation}
          returnKeyType="done"
          placeholder="Add a place or link"
          placeholderTextColor={colors['ink-subtle']}
          style={ONE_LINE_FIELD}
          className="h-full type-activity text-ink"
        />
      </View>
    </View>
  );
}
