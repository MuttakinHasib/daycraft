import { MAX_COUNT, MIN_COUNT, ONCE_A_DAY, steppedCount } from '@daycraft/domain';
import { useState } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';

import { IconButton, IconButtonSize, SectionLabel, Segmented, SegmentedTone } from '@/components/ui';
import { TABULAR } from '@/lib/tabular';

const CheckInType = {
  ONCE: 'once',
  COUNT: 'count',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
type CheckInType = (typeof CheckInType)[keyof typeof CheckInType];

const CHECK_IN_TYPES: { value: CheckInType; label: string }[] = [
  { value: CheckInType.ONCE, label: 'Once a day' },
  { value: CheckInType.COUNT, label: 'Count' },
];

interface CheckInTypeSectionProps {
  /** The draft's Count: 1 is "Once a day". */
  count: number;
  onChange: (count: number) => void;
}

/** The habit sheet's check-in type, and for a count habit the times-per-day stepper, 2 to 20. */
export function CheckInTypeSection({ count, onChange }: CheckInTypeSectionProps) {
  const isCount = count > ONCE_A_DAY;
  // What Count comes back to after a look at Once a day.
  const [times, setTimes] = useState(isCount ? count : MIN_COUNT);

  const pickType = (type: CheckInType) => onChange(type === CheckInType.COUNT ? times : ONCE_A_DAY);
  const step = (by: 1 | -1) => {
    const next = steppedCount(count, by);
    setTimes(next);
    onChange(next);
    // The buttons keep VoiceOver's focus, so the new number is said.
    AccessibilityInfo.announceForAccessibility(`${next} times per day`);
  };

  return (
    <View className="gap-2">
      <SectionLabel>Check-in type</SectionLabel>
      <Segmented
        tone={SegmentedTone.CARD}
        accessibilityLabel="Check-in type"
        options={CHECK_IN_TYPES}
        value={isCount ? CheckInType.COUNT : CheckInType.ONCE}
        onChange={pickType}
      />
      {isCount && (
        <View className="gap-2 rounded-card bg-card p-4">
          {/* At large text the stepper moves under its label instead of squeezing it. */}
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <SectionLabel muted>Times per day</SectionLabel>
            <View className="flex-row items-center gap-2">
              <IconButton
                solid
                icon="minus"
                size={IconButtonSize.LG}
                accessibilityLabel="Fewer times per day"
                disabled={count <= MIN_COUNT}
                onPress={() => step(-1)}
              />
              <Text
                accessibilityLabel={`${count} times per day`}
                style={TABULAR}
                className="min-w-8 text-center type-heading text-ink"
              >
                {count}
              </Text>
              <IconButton
                solid
                icon="plus"
                size={IconButtonSize.LG}
                accessibilityLabel="More times per day"
                disabled={count >= MAX_COUNT}
                onPress={() => step(1)}
              />
            </View>
          </View>
          <Text className="type-meta text-ink-muted">Each tap adds one · the day completes at {count}</Text>
        </View>
      )}
    </View>
  );
}
