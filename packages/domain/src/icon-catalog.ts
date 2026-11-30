import { ACTIVITY_ICONS, type IconName } from './icon-name';

/** A tab in the icon picker: a group of activity icons, shown by its first icon. */
export interface IconCategory {
  key: string;
  label: string;
  icons: readonly IconName[];
}

export const ICON_CATEGORIES: readonly IconCategory[] = [
  { key: 'day', label: 'Daily rhythm', icons: ['check', 'alarm', 'sun', 'moon'] },
  {
    key: 'health',
    label: 'Health and fitness',
    icons: ['run', 'dumbbell', 'activity', 'heart', 'drop', 'wind', 'leaf', 'mountain'],
  },
  { key: 'food', label: 'Food and home', icons: ['coffee', 'utensils', 'cart', 'home'] },
  {
    key: 'work',
    label: 'Work and study',
    icons: ['laptop', 'briefcase', 'doc', 'pen', 'book', 'cap', 'list-plus', 'trophy', 'rocket'],
  },
  { key: 'people', label: 'Calls and media', icons: ['phone', 'video', 'music', 'spark'] },
];

// Words that bring up each icon, in the person's language for an activity title.
const KEYWORDS: Record<string, readonly string[]> = {
  check: ['task', 'todo', 'done', 'check'],
  alarm: ['alarm', 'wake', 'rise', 'morning'],
  sun: ['sun', 'shine', 'morning', 'outside'],
  moon: ['moon', 'night', 'sleep', 'bed', 'wind', 'evening'],
  run: ['run', 'running', 'jog', 'walk', '5k'],
  dumbbell: ['gym', 'workout', 'lift', 'weights', 'training'],
  coffee: ['coffee', 'tea', 'breakfast', 'cafe'],
  utensils: ['lunch', 'dinner', 'meal', 'eat', 'cook', 'food'],
  book: ['read', 'reading', 'book', 'pages'],
  cap: ['study', 'class', 'course', 'learn', 'lecture', 'exam'],
  laptop: ['work', 'code', 'coding', 'deep', 'design'],
  video: ['meeting', 'call', 'sync', 'zoom', 'standup'],
  doc: ['write', 'draft', 'report', 'doc', 'notes', 'email', 'emails'],
  phone: ['phone', 'call', 'dentist', 'mom', 'dad'],
  pen: ['plan', 'journal', 'sketch', 'reflect'],
  heart: ['health', 'date', 'love', 'self', 'care'],
  leaf: ['garden', 'plants', 'nature', 'park'],
  drop: ['water', 'drink', 'hydrate', 'shower'],
  wind: ['breathe', 'meditate', 'meditation', 'yoga', 'stretch'],
  cart: ['shopping', 'shop', 'groceries', 'grocery', 'buy', 'errand'],
  home: ['home', 'clean', 'cleaning', 'laundry', 'chores', 'house'],
  music: ['music', 'guitar', 'piano', 'practice', 'song'],
  briefcase: ['office', 'client', 'commute', 'job', 'interview'],
  spark: ['idea', 'brainstorm', 'create', 'creative', 'project'],
  trophy: ['trophy', 'win', 'award', 'prize', 'competition'],
  mountain: ['mountain', 'hike', 'hiking', 'climb', 'summit', 'trek'],
  activity: ['activity', 'fitness', 'cardio', 'pulse'],
  rocket: ['rocket', 'launch', 'ship', 'startup', 'release'],
};

const MAX_SUGGESTIONS = 3;

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Up to three icons that fit the title: the most matching words first, then the picker's order. */
export function suggestIcons(title: string): IconName[] {
  const words = new Set(wordsOf(title));
  return ACTIVITY_ICONS.map((icon, order) => ({
    icon,
    order,
    score: (KEYWORDS[icon] ?? []).filter((keyword) => words.has(keyword)).length,
  }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ icon }) => icon);
}

/** The one icon to offer for a name: the last word that names one wins ("Morning run" runs rather than wakes). */
export function suggestedIcon(name: string): IconName | null {
  for (const word of wordsOf(name).reverse()) {
    const icon = suggestIcons(word)[0];
    if (icon) return icon;
  }
  return null;
}

/** What a sheet's icon row has to show. */
export interface IconRowContents {
  /** The row's own icons, in their fixed order. */
  choices: readonly IconName[];
  /** The picked icon, which the row always shows. */
  icon: IconName;
  /** An icon offered for what has been typed. */
  suggestion?: IconName | null;
}

/**
 * The icons of a sheet's icon row, as many as it has choices. A pick or a suggestion from outside the choices takes
 * a place at the end, the suggestion last, so the choices before them stay where they are. The picked icon is never
 * the one that makes room.
 */
export function iconRowIcons({ choices, icon, suggestion }: IconRowContents): IconName[] {
  const offered = suggestion && !choices.includes(suggestion) ? suggestion : null;
  const added: IconName[] = choices.includes(icon) || icon === offered ? [] : [icon];
  if (offered) added.push(offered);
  const kept = [...choices];
  for (let index = kept.length - 1, room = added.length; room > 0 && index >= 0; index--) {
    if (kept[index] === icon) continue;
    kept.splice(index, 1);
    room--;
  }
  return [...kept, ...added];
}

/** The activity icons whose name or a keyword starts with the search, in the picker's order. */
export function searchIcons(query: string): readonly IconName[] {
  const term = query.trim().toLowerCase();
  if (!term) return ACTIVITY_ICONS;
  return ACTIVITY_ICONS.filter(
    (icon) => icon.startsWith(term) || (KEYWORDS[icon] ?? []).some((keyword) => keyword.startsWith(term)),
  );
}

// What VoiceOver says for each activity icon and the goal row's two interface icons; the rest fall back to their
// design name.
const ICON_LABELS: Partial<Record<IconName, string>> = {
  'list-plus': 'Task',
  check: 'Check',
  alarm: 'Alarm',
  sun: 'Sun',
  moon: 'Moon',
  run: 'Running',
  dumbbell: 'Weights',
  coffee: 'Coffee',
  utensils: 'Meal',
  book: 'Reading',
  cap: 'Graduation cap',
  laptop: 'Laptop',
  video: 'Video call',
  doc: 'Document',
  phone: 'Phone call',
  pen: 'Writing',
  heart: 'Heart',
  leaf: 'Nature',
  drop: 'Water',
  wind: 'Breathing',
  cart: 'Shopping',
  home: 'Home',
  music: 'Music',
  briefcase: 'Work',
  spark: 'Idea',
  trophy: 'Trophy',
  mountain: 'Mountain',
  activity: 'Activity',
  rocket: 'Rocket',
  target: 'Target',
  flag: 'Flag',
};

/** The accessible name of an icon: its plain-language label, or its design name when it has none. */
export function iconLabel(icon: IconName): string {
  return ICON_LABELS[icon] ?? icon;
}
