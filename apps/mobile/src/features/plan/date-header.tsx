import { dateTitle, type ISODate } from '@daycraft/domain';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { scaledSlop } from '@/lib/scale';

const TITLE_SLOP = { top: scaledSlop(31, 7), bottom: scaledSlop(31, 7) };

interface DateHeaderProps {
  /** The date the title names. */
  date: ISODate;
  onPressTitle: () => void;
  /** What sits at the end of the title row, such as the progress ring. */
  accessory: ReactNode;
  subline: string;
  /** The week strip. */
  children: ReactNode;
}

/** The header Plan and the Goals tab share: a date title, the line under it and the week strip. */
export function DateHeader({ date, onPressTitle, accessory, subline, children }: DateHeaderProps) {
  const title = dateTitle(date);
  return (
    <View className="px-page pt-2 pb-2">
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title.monthDay}, ${title.year}. Choose a date`}
          onPress={onPressTitle}
          // The title line is about 31pt tall.
          hitSlop={TITLE_SLOP}
          className="shrink flex-row items-center gap-1.5 active:opacity-70"
        >
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            className="shrink type-date text-ink"
          >
            {`${title.monthDay}, `}
            <Text className="text-accent-text">{title.year}</Text>
          </Text>
          <Icon name="chev-r" size={20} strokeWidth={2.5} colorClassName="text-accent-text" />
        </Pressable>
        {accessory}
      </View>
      <Text className="mt-1 type-body-sm font-sans-medium text-ink-muted">{subline}</Text>
      {children}
    </View>
  );
}
