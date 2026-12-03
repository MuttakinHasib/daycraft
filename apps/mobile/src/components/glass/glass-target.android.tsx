import { BlurTargetView } from 'expo-blur';
import { useState } from 'react';

import type { GlassTargetProps } from './glass-target';
import { setGlassTarget, type GlassTargetView } from './glass-targets';

export function GlassTarget({ id, children }: GlassTargetProps) {
  // One callback for the layer's life, so it registers once rather than on every render.
  const [register] = useState(() => (view: GlassTargetView | null) => setGlassTarget(id, view));
  return (
    <BlurTargetView ref={register} style={{ flex: 1 }}>
      {children}
    </BlurTargetView>
  );
}
