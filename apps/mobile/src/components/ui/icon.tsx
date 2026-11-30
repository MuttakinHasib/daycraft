import { Icon as DaycraftIcon, type IconProps } from '@daycraft/icons/native';
import { use } from 'react';
import { withUniwind } from 'uniwind';

import { IconScaleContext } from '@/lib/scale';

// The glyph set's own default size.
const DEFAULT_SIZE = 24;

/** `size` is the design size; the glyph is drawn scaled for the phone. */
function ScaledIcon({ size = DEFAULT_SIZE, ...props }: IconProps) {
  const scale = use(IconScaleContext);
  return <DaycraftIcon {...props} size={size * scale} />;
}

/**
 * A Daycraft icon colored by a class, like text: `<Icon name="run" colorClassName="text-ink" />`.
 * Uniwind turns the class into the icon's `color` prop.
 */
export const Icon = withUniwind(ScaledIcon, {
  color: { fromClassName: 'colorClassName', styleProperty: 'color' },
});
