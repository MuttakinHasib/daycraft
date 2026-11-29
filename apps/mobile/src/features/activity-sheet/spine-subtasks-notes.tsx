import type { ActivityColor, SubtaskInput } from '@daycraft/domain';
import { useRef, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { colorValue, Icon, inkClassOn, ONE_LINE_FIELD, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

const ADD_ROW = 'Add subtask';
const NOTES_PLACEHOLDER = 'Add a note…';

let nextDraftKey = 0;

/** A fresh key for the next add row; it becomes the subtask's draft id once something is typed. */
function nextAddKey(): string {
  nextDraftKey += 1;
  return `draft-${nextDraftKey}`;
}

interface SubtasksSectionProps {
  hue: ActivityColor;
  subtasks: SubtaskInput[];
  /** Stages the whole list into the draft; blank lines are dropped when the task validates. */
  onChangeSubtasks: (subtasks: SubtaskInput[]) => void;
  /** A field took focus: the sheet keeps it above the keyboard. */
  onFieldFocus: () => void;
}

interface SubtaskRowProps {
  /** Null for the trailing "Add subtask" row. */
  subtask: SubtaskInput | null;
  index: number;
  hue: ActivityColor;
  /** Hairline above the row (every row but the first). */
  bordered: boolean;
  onType: (title: string) => void;
  onToggle: () => void;
  onRemove: () => void;
  onReturn: () => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  onFocus: () => void;
}

/**
 * One subtask row, or the "Add subtask" row when `subtask` is null. Both render the same element tree, so when the
 * add row turns into a subtask (same key) React keeps its text field: the cursor and the typed text stay put.
 */
function SubtaskRow(props: SubtaskRowProps) {
  const { subtask, index, hue, bordered, onType, onToggle, onRemove, onReturn, inputRef, onFocus } = props;
  const colors = useThemeColors();
  const isAdd = subtask === null;
  const done = subtask?.done ?? false;
  return (
    <View className={cn('h-14 flex-row items-center gap-3 pl-4', { 'border-t border-line': bordered })}>
      <View className="size-7 items-center justify-center">
        {isAdd ? (
          <Icon name="plus" size={18} colorClassName="text-ink-subtle" />
        ) : (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={subtask.title}
            hitSlop={10}
            onPress={onToggle}
            style={{
              borderColor: done ? colorValue(hue) : colors['line-strong'],
              backgroundColor: done ? colorValue(hue) : undefined,
            }}
            className="size-7 items-center justify-center rounded-full border-2"
          >
            {done && <Icon name="check" size={14} strokeWidth={3.2} colorClassName={inkClassOn(hue)} />}
          </Pressable>
        )}
      </View>
      <TextInput
        ref={inputRef}
        onFocus={onFocus}
        accessibilityLabel={isAdd ? 'Add subtask' : `Subtask ${index + 1}`}
        defaultValue={subtask?.title}
        onChangeText={onType}
        onSubmitEditing={onReturn}
        // Return on a subtask goes on to the add row; Return on the empty add row closes the keyboard.
        submitBehavior={isAdd ? 'blurAndSubmit' : 'submit'}
        returnKeyType={isAdd ? 'done' : 'next'}
        placeholder={ADD_ROW}
        placeholderTextColor={colors['ink-subtle']}
        style={ONE_LINE_FIELD}
        className={cn('h-14 flex-1 type-activity', {
          'text-ink': !done,
          'text-ink-muted line-through': done,
        })}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${subtask?.title || 'subtask'}`}
        accessibilityElementsHidden={isAdd}
        disabled={isAdd}
        hitSlop={8}
        onPress={onRemove}
        className={cn('size-11 items-center justify-center', { 'opacity-0': isAdd })}
      >
        <Icon name="x" size={15} colorClassName="text-ink-subtle" />
      </Pressable>
    </View>
  );
}

/**
 * The SUBTASKS card on the spine: one editable row per subtask — an open ring or a filled check tile — with
 * hairlines between and an "Add subtask" row at the end. Typing in "Add subtask" turns that row into a subtask
 * and a fresh "Add subtask" row appears below it; Return moves to that row; an empty Return closes the keyboard.
 * Everything stages into the draft and commits with the task; blank lines are dropped when it validates.
 */
export function SubtasksSection({ hue, subtasks, onChangeSubtasks, onFieldFocus }: SubtasksSectionProps) {
  const addRef = useRef<ComponentRef<typeof TextInput>>(null);
  // The add row's key; the repository gives unknown ids a real id when it saves.
  const [addKey, setAddKey] = useState(nextAddKey);
  return (
    <View className="gap-2">
      <SectionLabel>Subtasks</SectionLabel>
      <View className="overflow-hidden rounded-card bg-card">
        {/* One list, so the add row keeps its key (and its text field) when it becomes a subtask. */}
        {[
          ...subtasks.map((subtask, index) => (
            <SubtaskRow
              key={subtask.id}
              subtask={subtask}
              index={index}
              hue={hue}
              bordered={index > 0}
              onType={(title) =>
                onChangeSubtasks(subtasks.map((item, i) => (i === index ? { ...item, title } : item)))
              }
              onToggle={() =>
                onChangeSubtasks(subtasks.map((item, i) => (i === index ? { ...item, done: !item.done } : item)))
              }
              onRemove={() => onChangeSubtasks(subtasks.filter((_, i) => i !== index))}
              onReturn={() => addRef.current?.focus()}
              onFocus={onFieldFocus}
            />
          )),
          <SubtaskRow
            key={addKey}
            subtask={null}
            index={subtasks.length}
            hue={hue}
            bordered={subtasks.length > 0}
            inputRef={addRef}
            onType={(title) => {
              if (!title) return;
              onChangeSubtasks([...subtasks, { id: addKey, title, done: false }]);
              setAddKey(nextAddKey());
            }}
            onToggle={() => undefined}
            onRemove={() => undefined}
            onReturn={() => undefined}
            onFocus={onFieldFocus}
          />,
        ]}
      </View>
    </View>
  );
}

interface NotesSectionProps {
  notes: string;
  onChangeNotes: (notes: string) => void;
  /** The field took focus: the sheet keeps it above the keyboard. */
  onFieldFocus: () => void;
}

/** The NOTES field on the spine: a multiline field whose text stages into the draft. */
export function NotesSection({ notes, onChangeNotes, onFieldFocus }: NotesSectionProps) {
  const colors = useThemeColors();
  return (
    <View className="gap-2">
      <SectionLabel>Notes</SectionLabel>
      <TextInput
        accessibilityLabel="Notes"
        onFocus={onFieldFocus}
        defaultValue={notes}
        onChangeText={onChangeNotes}
        multiline
        placeholder={NOTES_PLACEHOLDER}
        placeholderTextColor={colors['ink-subtle']}
        textAlignVertical="top"
        className="min-h-24 rounded-field bg-sunken px-4 py-3 type-activity text-ink"
      />
    </View>
  );
}
