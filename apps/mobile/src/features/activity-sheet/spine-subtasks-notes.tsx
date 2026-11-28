import type { ActivityColor, SubtaskInput } from '@daycraft/domain';
import { Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel, strokeColor } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

const ADD_ROW = 'Add subtask';
const NOTES_PLACEHOLDER = 'Add notes, meeting links or phone numbers';

interface SubtasksSectionProps {
  hue: ActivityColor;
  subtasks: SubtaskInput[];
}

/**
 * The SUBTASKS card on the spine. Its lines are not editable yet (ticket 06): an empty state while
 * creating, and a duplicate's copied lines read-only. The commit still carries them either way.
 */
export function SubtasksSection({ hue, subtasks }: SubtasksSectionProps) {
  const colors = useThemeColors();
  return (
    <View className="gap-2.5">
      <SectionLabel>Subtasks</SectionLabel>
      {subtasks.length === 0 ? (
        <View className="rounded-card bg-card">
          <View className="h-12 flex-row items-center gap-3 px-4">
            <View
              style={{ borderColor: colors['line-strong'] }}
              className="size-5 rounded-check border-2 border-dashed"
            />
            <Text className="type-body text-ink-subtle">{ADD_ROW}</Text>
          </View>
        </View>
      ) : (
        <View className="rounded-card bg-card py-1">
          {subtasks.map((subtask, index) => (
            <View key={subtask.id ?? index} className="h-12 flex-row items-center gap-3 px-4">
              <View
                style={{
                  borderColor: strokeColor(hue),
                  backgroundColor: subtask.done ? colorValue(hue) : undefined,
                }}
                className="size-5 items-center justify-center rounded-check border-2"
              >
                {subtask.done && (
                  <Icon name="check" size={12} strokeWidth={3.2} colorClassName={inkClassOn(hue)} />
                )}
              </View>
              <Text
                numberOfLines={1}
                className={cn('min-w-0 flex-1 type-body', {
                  'text-ink': !subtask.done,
                  'text-ink-muted line-through': subtask.done,
                })}
              >
                {subtask.title}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

interface NotesSectionProps {
  notes: string;
}

/** The NOTES field on the spine; its text is not editable yet (ticket 06), so it renders what the draft carries. */
export function NotesSection({ notes }: NotesSectionProps) {
  return (
    <View className="gap-2.5">
      <SectionLabel>Notes</SectionLabel>
      <View className="min-h-12 rounded-field bg-sunken px-4 py-2.5">
        <Text className="type-body text-ink-subtle">{notes.trim() === '' ? NOTES_PLACEHOLDER : notes}</Text>
      </View>
    </View>
  );
}
