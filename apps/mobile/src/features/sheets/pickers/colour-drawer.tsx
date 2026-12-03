import { hexFromHsv, hsvFromHex } from '@daycraft/design-tokens';
import { ActivityHue, recentCustomColors, toHexColor, type ActivityColor, type IconName } from '@daycraft/domain';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel, strokeColor } from '@/components';
import { useUsedCustomColors } from '@/data/activity/activity-store';
import { TABULAR } from '@/lib/tabular';
import { useColorScheme } from '@/theme/app-theme';

import { ColourSlider, RAINBOW } from './colour-slider';
import { ColourSwatch } from './colour-swatch';
import { Drawer, DrawerHeader } from '@/features/sheets/drawer';

const NAMED_HUES = Object.values(ActivityHue);
// The presets grid: five columns, one swatch per cell.
const GRID_CELL_WIDTH = `${100 / 5}%` as const;
// The sliders' thumbs are smaller on the drawer than on the v2 sheets, per the export.
const SLIDER_THUMB = 20;
// The header's hex reads in a light tint of the hue itself (dark theme, per the export):
// half saturation at full brightness. A hueless color (black, white, grey) tints grey.
const CHIP_TINT_SATURATION = 0.5;

interface ColourDrawerProps {
  /** The sheet's color, shown on the sliders and in the presets. */
  color: ActivityColor;
  /** The sheet's icon, previewed on the tile in the color being chosen. */
  icon: IconName;
  onClose: () => void;
  /** The header check commits the picked color — a named hue or a custom hex code. */
  onCommit: (color: ActivityColor) => void;
}

interface PresetCellProps {
  color: ActivityColor;
  selected: boolean;
  onPick: () => void;
}

function PresetCell({ color, selected, onPick }: PresetCellProps) {
  return (
    <View style={{ width: GRID_CELL_WIDTH }} className="h-12 items-center justify-center">
      <ColourSwatch elevated color={color} selected={selected} onPress={onPick} />
    </View>
  );
}

/**
 * "Choose a color": the hue spectrum and the darkness slider (black → hue) with the resolved hex in
 * the header, a preview tile with the icon in the color being chosen, and the presets — the nine
 * named hues plus the recent custom colors. Nothing applies until the header check commits, so
 * confirming untouched keeps the color exactly as it was.
 */
export function ColourDrawer({ color, icon, onClose, onCommit }: ColourDrawerProps) {
  const scheme = useColorScheme();
  const used = useUsedCustomColors();
  // The sliders move hue and brightness; the saturation is kept, so a pale color (the slate hue, a
  // pastel custom one) survives opening the drawer and confirming untouched. Darkness runs from
  // black (0) to the hue at full brightness (1).
  const [hsv, setHsv] = useState(() => hsvFromHex(colorValue(color)));
  const [picked, setPicked] = useState<ActivityColor>(color);
  const hex = colorValue(picked);

  const presets: ActivityColor[] = [...NAMED_HUES, ...recentCustomColors(used)];
  if (!presets.includes(picked)) presets.push(picked);

  const setHue = (value: number) => {
    const next = { ...hsv, h: value * 360 };
    setHsv(next);
    setPicked(toHexColor(hexFromHsv(next)) ?? '#000000');
  };
  const setDarkness = (value: number) => {
    const next = { ...hsv, v: value };
    setHsv(next);
    setPicked(toHexColor(hexFromHsv(next)) ?? '#000000');
  };
  const pickPreset = (preset: ActivityColor) => {
    setHsv(hsvFromHex(colorValue(preset)));
    setPicked(preset);
  };

  const hexColor =
    scheme === 'dark'
      ? hexFromHsv({ h: hsv.h, s: hsv.s === 0 ? 0 : CHIP_TINT_SATURATION, v: 1 })
      : strokeColor(picked);

  return (
    <Drawer>
      <DrawerHeader
        title="Choose a color"
        onClose={onClose}
        onConfirm={() => onCommit(picked)}
        confirmLabel="Set color"
      />
      <View className="gap-4 px-page pt-2">
        <ColourSlider
          accessibilityLabel="Hue"
          value={hsv.h / 360}
          onChange={setHue}
          gradient={RAINBOW}
          thumbColor={hex}
          thumbSize={SLIDER_THUMB}
        />
        <ColourSlider
          accessibilityLabel="Darkness"
          value={hsv.v}
          onChange={setDarkness}
          gradient={`linear-gradient(to right, #000000, ${hexFromHsv({ h: hsv.h, s: hsv.s, v: 1 })})`}
          thumbColor={hex}
          thumbSize={SLIDER_THUMB}
        />
      </View>
      <View className="flex-row items-center gap-3 px-page pb-3 pt-4">
        <View
          accessibilityLabel="Preview"
          style={{ backgroundColor: colorValue(picked) }}
          className="size-11 items-center justify-center rounded-full"
        >
          <Icon name={icon} size={22} colorClassName={inkClassOn(picked)} />
        </View>
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} style={[TABULAR, { color: hexColor }]} className="type-activity">
            {hex.toUpperCase()}
          </Text>
          <SectionLabel muted>Presets</SectionLabel>
        </View>
      </View>
      <View className="flex-row flex-wrap gap-y-3 px-page">
        {presets.map((preset) => (
          <PresetCell
            key={preset}
            color={preset}
            selected={preset === picked}
            onPick={() => pickPreset(preset)}
          />
        ))}
      </View>
    </Drawer>
  );
}
