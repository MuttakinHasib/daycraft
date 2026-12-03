import { ICON_CATEGORIES, searchIcons, suggestIcons, type ActivityColor, type IconName } from '@daycraft/domain';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { colorValue, Icon, inkClassOn, ONE_LINE_FIELD } from '@/components';
import { cn } from '@/lib/cn';
import { scaledSlop } from '@/lib/scale';
import { useThemeColors } from '@/theme/app-theme';

import { colourName } from './colour-swatch';
import { Drawer, DrawerHeader } from '@/features/sheets/drawer';
import { IconCell } from './icon-cell';

// 36pt tabs in a form sheet drawn at about 96% (iOS 26): 46 is 44 on screen. Neighbors are only to the sides.
const TAB_SLOP = { top: scaledSlop(36, 5), bottom: scaledSlop(36, 5) };
// The same for the 44pt search field, whose touch the text input takes.
const SEARCH_SLOP = { top: 1, bottom: 1 };

interface IconDrawerProps {
  /** The sheet's color: the preview tile's fill and the picked cells' tint. */
  color: ActivityColor;
  /** The sheet's icon, shown picked. */
  icon: IconName;
  /** The sheet's title field, for icon suggestions. */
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
    <Drawer>
      <DrawerHeader
        title="Choose an icon"
        onClose={onClose}
        onConfirm={() => onCommit(picked)}
        confirmLabel="Set icon"
      />
      <View className="px-page pt-1">
        <View
          accessibilityLabel={`Preview, ${colourName(color)}`}
          style={{ backgroundColor: colorValue(color) }}
          className="size-11 items-center justify-center rounded-tile"
        >
          <Icon name={picked} size={22} colorClassName={inkClassOn(color)} />
        </View>
      </View>
      <View className="gap-4 px-page pb-1 pt-4">
        <View className="h-touch flex-row items-center gap-2.5 rounded-full bg-ink/8 px-4">
          <Icon name="search" size={16} colorClassName="text-ink-muted" />
          <TextInput
            accessibilityLabel="Search icons"
            hitSlop={SEARCH_SLOP}
            value={query}
            onChangeText={setQuery}
            placeholder="Search"
            placeholderTextColor={colors['ink-muted']}
            returnKeyType="search"
            style={ONE_LINE_FIELD}
            className="h-full flex-1 type-body text-ink"
          />
        </View>
        <View className="flex-row gap-0.5 rounded-full bg-ink/8 p-0.75">
          {ICON_CATEGORIES.map((item) => {
            const selected = !query.trim() && item.key === category;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                hitSlop={TAB_SLOP}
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
            <View className="min-h-8 flex-row items-center gap-1.5 self-start rounded-full bg-ink/8 px-3 py-1">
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
