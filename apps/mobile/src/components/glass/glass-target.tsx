import type { ReactNode } from 'react';

export interface GlassTargetProps {
  /** What glass surfaces over this layer call it. */
  id: string;
  children: ReactNode;
}

/** A layer glass can blur. iOS blurs whatever is behind a surface by itself, so only Android registers one. */
export function GlassTarget({ children }: GlassTargetProps) {
  return children;
}
