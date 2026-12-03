import {
  clampEnd,
  clampStart,
  derivedDuration,
  type MinutesOfDay,
} from '@daycraft/domain';
import { useState } from 'react';
import { View } from 'react-native';

import { Chip, ChipTone } from '@/components';
import { cn } from '@/lib/cn';

import { Drawer, DrawerHeader } from '@/features/sheets/drawer';
import { TimeWheels } from '@/features/sheets/time-wheels';

interface TimeDrawerProps {
  /** The draft's start, or null while the task is Anytime. */
  start: MinutesOfDay | null;
  /** The draft's duration: the wheels open with it when the draft has no start. */
  durationMinutes: number;
  /** The start to open on when the draft is Anytime: the last start the sheet held. */
  fallbackStart: MinutesOfDay;
  onClose: () => void;
  /** The header check: commits the picked schedule, or null to keep the date and go Anytime. */
  onCommit: (start: MinutesOfDay | null, durationMinutes: number) => void;
}

/**
 * "Pick a time": the dual start → end wheels, and Anytime
 * for a task that keeps its date without a time. The wheels stage the schedule; nothing reaches the
 * sheet until the header check commits it (the date drawer commits on tap instead, with no check).
 */
export function TimeDrawer({ start, durationMinutes, fallbackStart, onClose, onCommit }: TimeDrawerProps) {
  // A day edge is a point in time: it takes a new start and stays without a duration.
  const pointInTime = start !== null && durationMinutes === 0;
  const initialStart = clampStart(start ?? fallbackStart);
  const initialEnd = clampEnd(initialStart, initialStart + durationMinutes);
  const [anytime, setAnytime] = useState(start === null);
  const [ticks, setTicks] = useState({ start: initialStart, end: initialEnd });
  return (
    <Drawer>
      <DrawerHeader
        title="Pick a time"
        onClose={onClose}
        onConfirm={() =>
          onCommit(
            anytime ? null : clampStart(ticks.start),
            pointInTime ? 0 : derivedDuration(ticks.start, ticks.end),
          )
        }
        confirmLabel="Set time"
      />
      <View
        className={cn('px-3 pt-1 pb-2', { 'opacity-40': anytime })}
        pointerEvents={anytime ? 'none' : 'auto'}
      >
        <TimeWheels
          initialStart={initialStart}
          initialEnd={initialEnd}
          startOnly={pointInTime}
          onTick={(tickStart, tickEnd) => setTicks({ start: tickStart, end: tickEnd })}
        />
      </View>
      {!pointInTime && (
        <View className="flex-row justify-center pb-3">
          <Chip
            tone={ChipTone.TRANSLUCENT}
            selected={anytime}
            accessibilityLabel="Anytime: keep the date without a time"
            onPress={() => setAnytime((current) => !current)}
          >
            Anytime
          </Chip>
        </View>
      )}
    </Drawer>
  );
}
