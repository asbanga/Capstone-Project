// JOURNAL LIST HELPERS
// Search, A–Z grouping, and status labels for the journal. Plain functions, no UI.
import type { JournalEntry, JournalStatus } from '@/api/types';

export const STATUS_LABELS: Record<JournalStatus, string> = {
  tried: 'Visited',
  want_to_try: 'Interested',
};

export const STATUS_COLORS: Record<JournalStatus, string> = {
  tried: '#268bd2',
  want_to_try: '#eab308',
};

const OTHER = '#';

// "élan" → "E". Names starting with a digit or symbol ("7 Brew") go under "#".
function letterFor(name: string): string {
  const first = name.trim().normalize('NFD').charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : OTHER;
}

// Entries whose name contains `query` (trimmed, any case), grouped by first letter.
// Groups are A–Z with "#" last; entries in a group are sorted by name.
export function groupEntriesByLetter(
  entries: JournalEntry[],
  query: string,
): [string, JournalEntry[]][] {
  const search = query.trim().toLowerCase();
  const groups = new Map<string, JournalEntry[]>();

  for (const entry of entries) {
    if (search && !entry.name.toLowerCase().includes(search)) continue;
    const letter = letterFor(entry.name);
    groups.set(letter, [...(groups.get(letter) ?? []), entry]);
  }

  return [...groups.entries()]
    .map(([letter, group]): [string, JournalEntry[]] => [
      letter,
      group.sort((a, b) => a.name.localeCompare(b.name)),
    ])
    .sort(([a], [b]) => (a === OTHER ? 1 : b === OTHER ? -1 : a.localeCompare(b)));
}
