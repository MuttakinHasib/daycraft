import { Text } from 'react-native';

import { cn } from '@/lib/cn';

interface SectionLabelProps {
  children: string;
  /** `ink-muted`, for an `elevated` background, where `ink-subtle` only just reaches 4.5:1 in dark. */
  muted?: boolean;
}

export function SectionLabel({ children, muted = false }: SectionLabelProps) {
  return (
    <Text className={cn('type-label uppercase', { 'text-ink-subtle': !muted, 'text-ink-muted': muted })}>
      {children}
    </Text>
  );
}
