import { act, renderHook, waitFor } from '@testing-library/react-native';

import { listJournal } from '@/api/journal';
import { ApiError, type JournalEntry, type User } from '@/api/types';
import { useAuth } from '@/context/auth-context';
import { notifyJournalChanged, useJournal } from '@/hooks/use-journal';

jest.mock('@/api/journal', () => ({ listJournal: jest.fn() }));
jest.mock('@/context/auth-context', () => ({ useAuth: jest.fn() }));

const mockList = jest.mocked(listJournal);

const jane: User = { id: 'u1', email: 'jane@example.com', display_name: 'Jane' };
const sam: User = { id: 'u2', email: 'sam@example.com', display_name: 'Sam' };

function entry(id: string, name: string): JournalEntry {
  return { id, place_id: `p_${id}`, name, status: 'tried', notes: '' };
}

function signIn(user: User | null, isLoading = false) {
  jest.mocked(useAuth).mockReturnValue({
    user,
    isLoading,
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  signIn(jane);
});

test('does not request when signed out', async () => {
  signIn(null);
  const { result } = await renderHook(() => useJournal());

  expect(mockList).not.toHaveBeenCalled();
  expect(result.current).toMatchObject({ entries: [], loading: false, signedIn: false });
});

test('waits while the saved session is still loading', async () => {
  signIn(null, true);
  const { result } = await renderHook(() => useJournal());

  expect(mockList).not.toHaveBeenCalled();
  expect(result.current.loading).toBe(true);
});

test('loads entries when signed in', async () => {
  const entries = [entry('e1', "Arby's")];
  mockList.mockResolvedValue(entries);
  const { result } = await renderHook(() => useJournal());

  expect(result.current.signedIn).toBe(true);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.entries).toEqual(entries);
  expect(result.current.error).toBeNull();
});

test('reports the backend error', async () => {
  mockList.mockRejectedValue(new ApiError(500, 'Database unavailable'));
  const { result } = await renderHook(() => useJournal());

  await waitFor(() => expect(result.current.error).toBe('Database unavailable'));
  expect(result.current.entries).toEqual([]);
});

test('reports a generic error when there is no backend message', async () => {
  mockList.mockRejectedValue(new Error('boom'));
  const { result } = await renderHook(() => useJournal());

  await waitFor(() => expect(result.current.error).toBe('Could not load your journal.'));
});

test('reload fetches again and replaces the entries', async () => {
  mockList.mockResolvedValueOnce([entry('e1', "Arby's")]);
  const { result } = await renderHook(() => useJournal());
  await waitFor(() => expect(result.current.entries).toHaveLength(1));

  mockList.mockResolvedValueOnce([entry('e1', "Arby's"), entry('e2', 'Baha Burger')]);
  await act(async () => result.current.reload());

  await waitFor(() => expect(result.current.entries).toHaveLength(2));
  expect(mockList).toHaveBeenCalledTimes(2);
});

test('reloads when another screen reports a change', async () => {
  mockList.mockResolvedValueOnce([entry('e1', "Arby's")]);
  const { result } = await renderHook(() => useJournal());
  await waitFor(() => expect(result.current.entries).toHaveLength(1));

  mockList.mockResolvedValueOnce([]);
  await act(async () => notifyJournalChanged());

  await waitFor(() => expect(result.current.entries).toEqual([]));
  expect(mockList).toHaveBeenCalledTimes(2);
});

test("never shows the previous account's entries after switching accounts", async () => {
  mockList.mockResolvedValueOnce([entry('e1', "Jane's place")]);
  const { result, rerender } = await renderHook(() => useJournal());
  await waitFor(() => expect(result.current.entries).toHaveLength(1));

  let resolveSam: (entries: JournalEntry[]) => void = () => {};
  mockList.mockReturnValueOnce(new Promise(resolve => (resolveSam = resolve)));
  signIn(sam);
  await rerender({});

  expect(result.current.entries).toEqual([]);
  expect(result.current.loading).toBe(true);

  await act(async () => resolveSam([entry('e9', "Sam's place")]));
  expect(result.current.entries).toEqual([entry('e9', "Sam's place")]);
});
