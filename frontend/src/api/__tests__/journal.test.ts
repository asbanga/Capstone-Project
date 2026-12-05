import { apiRequest } from '@/api/client';
import {
  createJournalEntry,
  deleteJournalEntry,
  listJournal,
  updateJournalEntry,
} from '@/api/journal';
import { ApiError, type JournalEntry } from '@/api/types';

jest.mock('@/api/client', () => ({ apiRequest: jest.fn() }));

const mockApiRequest = apiRequest as jest.MockedFunction<typeof apiRequest>;

const entry: JournalEntry = {
  id: 'e1',
  place_id: 'p1',
  name: 'Trattoria Roma',
  status: 'tried',
  notes: '',
};

beforeEach(() => {
  mockApiRequest.mockReset();
});

test('listJournal requests GET /journal and returns the entries array', async () => {
  mockApiRequest.mockResolvedValue({ entries: [entry] });

  await expect(listJournal()).resolves.toEqual([entry]);
  expect(mockApiRequest).toHaveBeenCalledWith('/journal');
});

test('createJournalEntry POSTs the body', async () => {
  mockApiRequest.mockResolvedValue(entry);
  const body = { place_id: 'p1', name: 'Trattoria Roma', status: 'tried' as const, notes: '' };

  await expect(createJournalEntry(body)).resolves.toEqual(entry);
  expect(mockApiRequest).toHaveBeenCalledWith('/journal', { method: 'POST', body });
});

test('updateJournalEntry PATCHes only the given fields', async () => {
  mockApiRequest.mockResolvedValue({ ...entry, notes: 'Great' });

  await updateJournalEntry('e1', { notes: 'Great' });
  expect(mockApiRequest).toHaveBeenCalledWith('/journal/e1', {
    method: 'PATCH',
    body: { notes: 'Great' },
  });
});

test('updateJournalEntry encodes the id', async () => {
  mockApiRequest.mockResolvedValue(entry);

  await updateJournalEntry('a/b', { status: 'tried' });
  expect(mockApiRequest).toHaveBeenCalledWith('/journal/a%2Fb', expect.anything());
});

test('deleteJournalEntry sends DELETE and resolves undefined', async () => {
  mockApiRequest.mockResolvedValue(undefined);

  await expect(deleteJournalEntry('e1')).resolves.toBeUndefined();
  expect(mockApiRequest).toHaveBeenCalledWith('/journal/e1', { method: 'DELETE' });
});

test('passes the backend error through', async () => {
  const error = new ApiError(409, 'This place is already in your journal');
  mockApiRequest.mockRejectedValue(error);

  await expect(
    createJournalEntry({ place_id: 'p1', name: 'Trattoria Roma', status: 'tried', notes: '' }),
  ).rejects.toBe(error);
});
