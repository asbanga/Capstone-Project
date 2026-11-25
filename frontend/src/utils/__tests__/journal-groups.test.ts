import type { JournalEntry } from '@/api/types';
import { groupEntriesByLetter } from '@/utils/journal-groups';

function entry(name: string): JournalEntry {
  return { id: name, place_id: `p_${name}`, name, status: 'tried', notes: '' };
}

const names = (groups: [string, JournalEntry[]][]) =>
  groups.map(([letter, entries]) => [letter, entries.map(e => e.name)]);

test('groups by first letter, sorted', () => {
  const groups = groupEntriesByLetter([entry("Chili's"), entry("Arby's"), entry('Baha Burger')], '');

  expect(names(groups)).toEqual([
    ['A', ["Arby's"]],
    ['B', ['Baha Burger']],
    ['C', ["Chili's"]],
  ]);
});

test('sorts entries by name within a group', () => {
  const groups = groupEntriesByLetter([entry('Bistro V'), entry('Baha Burger')], '');

  expect(names(groups)).toEqual([['B', ['Baha Burger', 'Bistro V']]]);
});

test('puts names that do not start with A-Z under "#", last', () => {
  const groups = groupEntriesByLetter(
    [entry('7 Brew'), entry('élan'), entry("zaxby's"), entry('¡Hola!')],
    '',
  );

  expect(names(groups)).toEqual([
    ['E', ['élan']],
    ['Z', ["zaxby's"]],
    ['#', ['¡Hola!', '7 Brew']], // localeCompare puts punctuation before digits
  ]);
});

test('filters by a trimmed, case-insensitive search', () => {
  const groups = groupEntriesByLetter([entry("Arby's"), entry('Baha Burger')], '  BAHA ');

  expect(names(groups)).toEqual([['B', ['Baha Burger']]]);
});

test('returns no groups when nothing matches', () => {
  expect(groupEntriesByLetter([entry("Arby's")], 'sushi')).toEqual([]);
});
