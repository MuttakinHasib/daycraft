import type { ActivityColor, SubtaskInput } from '@daycraft/domain';
import { Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

const ADD_ROW = 'Add subtask';
const NOTES_PLACEHOLDER = 'Add a note…';

const ROW = 'h-14 flex-row items-center gap-3 px-4';

interface SubtasksSectionProps {
  hue: ActivityColor;
  subtasks: SubtaskInput[];
}

/**
 * The SUBTASKS card on the spine: one row per subtask — an open ring or a filled check tile — with
 * hairlines between and an "Add subtask" row at the end. Its lines are not editable yet (ticket 06):
 * an empty state while creating, and a duplicate's copied lines read-only. The commit still carries
 * them either way.
 */
export function SubtasksSection({ hue, subtasks }: SubtasksSectionProps) {
  const colors = useThemeColors();
  return (
    <View className="gap-2.5">
      <SectionLabel>Subtasks</SectionLabel>
      <View className="overflow-hidden rounded-card bg-card">
        {subtasks.map((subtask, index) => (
          <View key={subtask.id ?? index} className={cn(ROW, { 'border-t border-line': index > 0 })}>
            <View
              style={{
                borderColor: subtask.done ? colorValue(hue) : colors['line-strong'],
                backgroundColor: subtask.done ? colorValue(hue) : undefined,
              }}
              className="size-7 items-center justify-center rounded-full border-2"
            >
              {subtask.done && (
                <Icon name="check" size={14} strokeWidth={3.2} colorClassName={inkClassOn(hue)} />
              )}
            </View>
            <Text
              numberOfLines={1}
              className={cn('min-w-0 flex-1 type-activity', {
                'text-ink': !subtask.done,
                'text-ink-muted line-through': subtask.done,
              })}
            >
              {subtask.title}
            </Text>
          </View>
        ))}
        <View className={cn(ROW, { 'border-t border-line': subtasks.length > 0 })}>
          <Icon name="plus" size={18} colorClassName="text-ink-subtle" />
          <Text className="type-activity text-ink-subtle">{ADD_ROW}</Text>
        </View>
      </View>
    </View>
  );
}

interface NotesSectionProps {
  notes: string;
}

/** The NOTES field on the spine; its text is not editable yet (ticket 06), so it renders what the draft carries. */
export function NotesSection({ notes }: NotesSectionProps) {
  const empty = notes.trim() === '';
  return (
    <View className="gap-2.5">
      <SectionLabel>Notes</SectionLabel>
      <View className="min-h-24 rounded-field bg-sunken px-4 py-3">
        <Text className={cn('type-activity', { 'text-ink-subtle': empty, 'text-ink': !empty })}>
          {empty ? NOTES_PLACEHOLDER : notes}
        </Text>
      </View>
    </View>
  );
}
