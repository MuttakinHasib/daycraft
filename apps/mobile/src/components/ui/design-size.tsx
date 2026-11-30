import { SPACING_UNIT } from '@daycraft/design-tokens';
import type { ReactNode } from 'react';
import { ScopedVariables } from 'uniwind';

import { IconScaleContext } from '@/lib/scale';

const DESIGN_VARIABLES = { '--spacing': SPACING_UNIT };

interface DesignSizeProps {
  children: ReactNode;
}

/**
 * Keeps its subtree at the design size on every phone. For the timeline, whose rows sit at fixed positions that its
 * classes have to line up with.
 */
export function DesignSize({ children }: DesignSizeProps) {
  return (
    <ScopedVariables variables={DESIGN_VARIABLES}>
      <IconScaleContext value={1}>{children}</IconScaleContext>
    </ScopedVariables>
  );
}
