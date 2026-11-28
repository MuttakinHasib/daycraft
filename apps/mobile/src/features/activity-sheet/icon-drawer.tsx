import { ICON_CATEGORIES, searchIcons, suggestIcons, type ActivityColor, type IconName } from '@daycraft/domain';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { colorValue, Icon, inkClassOn, ONE_LINE_FIELD } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

import { colourName } from './colour-sheets';
import { Drawer, DrawerHeader } from './drawer';
import { IconCell } from './icon-cell';

interface IconDrawerProps {
  /** The sheet's color: the preview tile's fill and the picked cells' tint. */
  color: ActivityColor;
  /** The sheet's icon, shown picked. */
  icon: IconName;
  /** The activity's title, for icon suggestions. */
  title: string;
  onClose: () => void;
  /** The header check commits the picked icon. */
  onCommit: (icon: IconName) => void;
}

/**
 * "Choose an icon": the identity tile previewing the pick in the sheet's color, then search, the
 * category tabs, the title's suggestions and the catalog grid. Picking updates the tile at once;
 * nothing reaches the sheet until the header check commits.
 */
export function IconDrawer({ color, icon, title, onClose, onCommit }: IconDrawerProps) {
  const colors = useThemeColors();
  const [picked, setPicked] = useState(icon);
  const [category, setCategory] = useState(ICON_CATEGORIES[0]?.key ?? '');
  const [query, setQuery] = useState('');
  const suggestions = suggestIcons(title);
  const shown = query.trim()
    ? searchIcons(query)
    : (ICON_CATEGORIES.find((item) => item.key === category)?.icons ?? []);
  return (
    <Drawer onClose={onClose}>
      <DrawerHeader
        title="Choose an icon"
        chip={picked}
        onClose={onClose}
        onConfirm={() => onCommit(picked)}
        confirmLabel="Set icon"
      />
      <View className="px-5 pt-1">
        <View
          accessibilityLabel={`Preview, ${colourName(color)}`}
          style={{ backgroundColor: colorValue(color) }}
          className="size-11 items-center justify-center rounded-tile"
        >
          <Icon name={picked} size={22} colorClassName={inkClassOn(color)} />
        </View>
      </View>
      <View className="gap-4 px-5 pb-1 pt-4">
        <View className="h-11 flex-row items-center gap-2.5 rounded-full bg-sunken px-4">
          <Icon name="search" size={16} colorClassName="text-ink-subtle" />
          <TextInput
            accessibilityLabel="Search icons"
            value={query}
            onChangeText={setQuery}
            placeholder="Search"
            placeholderTextColor={colors['ink-subtle']}
            returnKeyType="search"
            style={ONE_LINE_FIELD}
            className="h-full flex-1 type-body text-ink"
          />
        </View>
        <View className="flex-row gap-0.5 rounded-full bg-sunken p-0.75">
          {ICON_CATEGORIES.map((item) => {
            const selected = !query.trim() && item.key === category;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected }}
                onPress={() => {
                  setQuery('');
                  setCategory(item.key);
                }}
                className={cn('h-9 flex-1 items-center justify-center rounded-full', { 'bg-accent': selected })}
              >
                <Icon
                  name={item.icons[0] ?? 'check'}
                  size={18}
                  colorClassName={selected ? 'text-on-accent' : 'text-ink-muted'}
                />
              </Pressable>
            );
          })}
        </View>
        {suggestions.length > 0 && (
          <View className="gap-3">
            <View className="h-8 flex-row items-center gap-1.5 self-start rounded-full bg-sunken px-3">
              <Icon name="spark" size={14} colorClassName="text-ink-muted" />
              <Text className="type-control font-sans-semibold text-ink">Suggestions</Text>
            </View>
            <View className="flex-row flex-wrap">
              {suggestions.map((option) => (
                <IconCell
                  key={option}
                  icon={option}
                  color={color}
                  selected={option === picked}
                  onPress={() => setPicked(option)}
                />
              ))}
            </View>
          </View>
        )}
        <View className="flex-row flex-wrap gap-y-2.5">
          {shown.map((option) => (
            <IconCell
              key={option}
              icon={option}
              color={color}
              selected={option === picked}
              onPress={() => setPicked(option)}
            />
          ))}
          {shown.length === 0 && (
            <Text className="w-full py-4 text-center type-body-sm text-ink-muted">No icons match “{query.trim()}”</Text>
          )}
        </View>
      </View>
    </Drawer>
  );
}
