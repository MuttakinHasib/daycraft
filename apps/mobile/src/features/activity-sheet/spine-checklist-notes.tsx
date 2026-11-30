import type { ActivityColor } from '@daycraft/domain';
import { useRef, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { asOneParagraph, colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

interface ChecklistItem {
  /** Missing on a row that has no id yet; the add row gives the ones it creates a draft id. */
  id?: string;
  title: string;
  done: boolean;
}

const NOTES_PLACEHOLDER = 'Add a note…';

let nextDraftKey = 0;

/** A fresh key for the next add row; it becomes the item's draft id once something is typed. */
function nextAddKey(): string {
  nextDraftKey += 1;
  return `draft-${nextDraftKey}`;
}

interface ChecklistSectionProps {
  /** The section's heading, such as "Subtasks". */
  title: string;
  /** What VoiceOver calls one row, such as "Subtask": its field reads "Subtask 2". */
  itemName: string;
  /** The trailing row's label, such as "Add subtask". */
  addLabel: string;
  hue: ActivityColor;
  items: ChecklistItem[];
  /** Stages the whole list into the caller's draft, blank lines included; saving decides what to drop. */
  onChangeItems: (items: ChecklistItem[]) => void;
  /** Ticks a row. Left out, the tick stages with the rest through `onChangeItems`. */
  onToggleItem?: (index: number) => void;
  /** A field took focus: the sheet keeps it above the keyboard. */
  onFieldFocus: () => void;
}

interface ChecklistRowProps {
  /** Null for the trailing add row. */
  item: ChecklistItem | null;
  index: number;
  itemName: string;
  addLabel: string;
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
 * One checklist row, or the add row when `item` is null. Both render the same element tree, so when the
 * add row turns into an item (same key) React keeps its text field: the cursor and the typed text stay put.
 */
function ChecklistRow(props: ChecklistRowProps) {
  const { item, index, itemName, addLabel, hue, bordered } = props;
  const { onType, onToggle, onRemove, onReturn, inputRef, onFocus } = props;
  const colors = useThemeColors();
  const isAdd = item === null;
  const done = item?.done ?? false;
  return (
    <View className={cn('min-h-14 flex-row items-center gap-3 pl-4', { 'border-t border-line': bordered })}>
      {isAdd ? (
        <View className="size-7 items-center justify-center">
          <Icon name="plus" size={18} colorClassName="text-ink-subtle" />
        </View>
      ) : (
        // A 44pt target around the 28pt circle. The negative margin keeps the row laid out around the circle,
        // and a hitSlop would stop at a 28pt parent's bounds.
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={item.title || `${itemName} ${index + 1}`}
          onPress={onToggle}
          className="-mx-2 size-touch items-center justify-center"
        >
          <View
            style={{
              borderColor: done ? colorValue(hue) : colors['line-strong'],
              backgroundColor: done ? colorValue(hue) : undefined,
            }}
            className="size-7 items-center justify-center rounded-full border-2"
          >
            {done && <Icon name="check" size={14} strokeWidth={3.2} colorClassName={inkClassOn(hue)} />}
          </View>
        </Pressable>
      )}
      <TextInput
        ref={inputRef}
        onFocus={onFocus}
        accessibilityLabel={isAdd ? addLabel : `${itemName} ${index + 1}`}
        defaultValue={item?.title}
        onChangeText={(text) => onType(asOneParagraph(text))}
        // Wraps instead of clipping a long line, and grows the row with it.
        multiline
        scrollEnabled={false}
        onSubmitEditing={onReturn}
        // Return on an item goes on to the add row; Return on the empty add row closes the keyboard.
        submitBehavior={isAdd ? 'blurAndSubmit' : 'submit'}
        returnKeyType={isAdd ? 'done' : 'next'}
        placeholder={addLabel}
        placeholderTextColor={colors['ink-subtle']}
        className={cn('flex-1 pt-3.75 pb-4.25 type-activity', {
          'text-ink': !done,
          'text-ink-muted line-through': done,
        })}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item?.title || itemName.toLowerCase()}`}
        accessibilityElementsHidden={isAdd}
        disabled={isAdd}
        hitSlop={8}
        onPress={onRemove}
        className={cn('size-touch items-center justify-center', { 'opacity-0': isAdd })}
      >
        <Icon name="x" size={15} colorClassName="text-ink-subtle" />
      </Pressable>
    </View>
  );
}

/**
 * A checklist card on the spine, such as a task's subtasks: one editable row per item with a round mark that
 * fills with the hue when done, hairlines between, and an add row at the end. Typing in the add row turns it into
 * an item and a fresh add row appears below it; Return moves to that row; an empty Return closes the keyboard.
 */
export function ChecklistSection(props: ChecklistSectionProps) {
  const { title, itemName, addLabel, hue, items, onChangeItems, onFieldFocus } = props;
  const stageToggle = (index: number) =>
    onChangeItems(items.map((other, i) => (i === index ? { ...other, done: !other.done } : other)));
  const { onToggleItem = stageToggle } = props;
  const addRef = useRef<ComponentRef<typeof TextInput>>(null);
  // The add row's key; the repository gives unknown ids a real id when it saves.
  const [addKey, setAddKey] = useState(nextAddKey);
  return (
    <View className="gap-2">
      <SectionLabel>{title}</SectionLabel>
      <View className="overflow-hidden rounded-card bg-card">
        {/* One list, so the add row keeps its key (and its text field) when it becomes an item. */}
        {[
          ...items.map((item, index) => (
            <ChecklistRow
              key={item.id}
              item={item}
              index={index}
              itemName={itemName}
              addLabel={addLabel}
              hue={hue}
              bordered={index > 0}
              onType={(typed) =>
                onChangeItems(items.map((other, i) => (i === index ? { ...other, title: typed } : other)))
              }
              onToggle={() => onToggleItem(index)}
              onRemove={() => onChangeItems(items.filter((_, i) => i !== index))}
              onReturn={() => addRef.current?.focus()}
              onFocus={onFieldFocus}
            />
          )),
          <ChecklistRow
            key={addKey}
            item={null}
            index={items.length}
            itemName={itemName}
            addLabel={addLabel}
            hue={hue}
            bordered={items.length > 0}
            inputRef={addRef}
            onType={(typed) => {
              if (!typed) return;
              onChangeItems([...items, { id: addKey, title: typed, done: false }]);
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
