import { glass } from '@daycraft/design-tokens';
import { ColorScheme } from '@daycraft/domain';

/**
 * The glass rim as one border, so it curves with the glass. The top takes the highlight in dark only: in light
 * the highlight is white, and on a white sheet the top of a button's circle would be missing.
 */
export function glassRim(scheme: ColorScheme) {
  return {
    borderColor: glass.edge[scheme],
    borderTopColor: scheme === ColorScheme.DARK ? glass.highlight[scheme] : glass.edge[scheme],
    borderWidth: 1,
  };
}
