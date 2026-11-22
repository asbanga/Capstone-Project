import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import { createJournalEntry, deleteJournalEntry, updateJournalEntry } from '@/api/journal';
import { ApiError, type JournalEntry } from '@/api/types';
import RestaurantScreen from '@/app/restaurant/[placeId]';
import { notifyJournalChanged, useJournal } from '@/hooks/use-journal';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useLocalSearchParams: () => ({ placeId: 'p1', name: 'Trattoria Roma' }),
}));
jest.mock('@/hooks/use-journal', () => ({
  useJournal: jest.fn(),
  notifyJournalChanged: jest.fn(),
}));
jest.mock('@/api/journal', () => ({
  createJournalEntry: jest.fn(),
  updateJournalEntry: jest.fn(),
  deleteJournalEntry: jest.fn(),
}));

const mockReload = jest.fn();
const mockNotify = jest.mocked(notifyJournalChanged);
const mockCreate = jest.mocked(createJournalEntry);
const mockUpdate = jest.mocked(updateJournalEntry);
const mockDelete = jest.mocked(deleteJournalEntry);

const saved: JournalEntry = {
  id: 'e1',
  place_id: 'p1',
  name: 'Trattoria Roma',
  status: 'want_to_try',
  notes: 'Try the lasagna',
};

function journal(state: Partial<ReturnType<typeof useJournal>>) {
  jest.mocked(useJournal).mockReturnValue({
    entries: [],
    loading: false,
    error: null,
    signedIn: true,
    reload: mockReload,
    ...state,
  });
}

const saveButton = () => screen.getByRole('button', { name: 'Save' });

async function chooseStatus(label: 'Visited' | 'Interested') {
  await fireEvent.press(screen.getByLabelText(/^Journal status/));
  await fireEvent.press(screen.getByRole('button', { name: label }));
}

// The buttons of the most recent Alert.alert call.
function alertButtons(): AlertButton[] {
  return jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  journal({});
});

test('new entry: Save is disabled until a status is chosen', async () => {
  await render(<RestaurantScreen />);

  expect(screen.getByText('Not in your journal')).toBeOnTheScreen();
  expect(saveButton()).toBeDisabled();

  await chooseStatus('Visited');
  expect(saveButton()).toBeEnabled();
});

test('new entry: saves with POST', async () => {
  mockCreate.mockResolvedValue({ ...saved, status: 'tried', notes: 'Great pasta' });
  await render(<RestaurantScreen />);

  await chooseStatus('Visited');
  await fireEvent.changeText(screen.getByLabelText('Journal notes'), 'Great pasta');
  await fireEvent.press(saveButton());

  expect(mockCreate).toHaveBeenCalledWith({
    place_id: 'p1',
    name: 'Trattoria Roma',
    status: 'tried',
    notes: 'Great pasta',
  });
  await waitFor(() => expect(mockNotify).toHaveBeenCalled());
});

test('double tap only posts once', async () => {
  mockCreate.mockReturnValue(new Promise(() => {}));
  await render(<RestaurantScreen />);

  await chooseStatus('Interested');
  await fireEvent.press(saveButton());
  await fireEvent.press(saveButton());

  expect(mockCreate).toHaveBeenCalledTimes(1);
});

test('existing entry: pre-fills and PATCHes only changes', async () => {
  journal({ entries: [saved] });
  mockUpdate.mockResolvedValue({ ...saved, status: 'tried' });
  await render(<RestaurantScreen />);

  expect(screen.getByText('Interested')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('Try the lasagna')).toBeOnTheScreen();
  expect(saveButton()).toBeDisabled();

  await chooseStatus('Visited');
  await fireEvent.press(saveButton());

  expect(mockUpdate).toHaveBeenCalledWith('e1', { status: 'tried' });
  await waitFor(() => expect(mockNotify).toHaveBeenCalled());
});

test('remove asks first, then deletes', async () => {
  journal({ entries: [saved] });
  mockDelete.mockResolvedValue(undefined);
  await render(<RestaurantScreen />);

  await fireEvent.press(screen.getByRole('button', { name: 'Remove from journal' }));
  expect(Alert.alert).toHaveBeenCalledWith(
    'Remove from journal?',
    'This deletes your notes too.',
    expect.any(Array),
  );
  expect(mockDelete).not.toHaveBeenCalled();

  await act(async () => alertButtons().find(b => b.text === 'Remove')!.onPress!());

  expect(mockDelete).toHaveBeenCalledWith('e1');
  await waitFor(() => expect(mockNotify).toHaveBeenCalled());
  expect(await screen.findByText('Not in your journal')).toBeOnTheScreen();
});

test('no remove button without an entry', async () => {
  await render(<RestaurantScreen />);

  expect(screen.queryByRole('button', { name: 'Remove from journal' })).not.toBeOnTheScreen();
});

test('journal load error disables saving and retries', async () => {
  journal({ error: 'Database unavailable' });
  await render(<RestaurantScreen />);

  expect(screen.getByText('Database unavailable')).toBeOnTheScreen();
  expect(saveButton()).toBeDisabled();

  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('save error is shown', async () => {
  mockCreate.mockRejectedValue(new ApiError(409, 'This place is already in your journal'));
  await render(<RestaurantScreen />);

  await chooseStatus('Visited');
  await fireEvent.press(saveButton());

  expect(await screen.findByText('This place is already in your journal')).toBeOnTheScreen();
  expect(saveButton()).toBeEnabled();
});

test('signed out: Save asks to log in', async () => {
  journal({ signedIn: false });
  await render(<RestaurantScreen />);

  await chooseStatus('Visited');
  await fireEvent.press(saveButton());

  expect(mockCreate).not.toHaveBeenCalled();
  expect(Alert.alert).toHaveBeenCalledWith('Log in to save', 'Log in to keep a journal.', expect.any(Array));
  await alertButtons().find(b => b.text === 'Log in')!.onPress!();
  expect(mockPush).toHaveBeenCalledWith('/login');
});
