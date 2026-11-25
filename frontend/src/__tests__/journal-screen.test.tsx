import { fireEvent, render, screen } from '@testing-library/react-native';

import type { JournalEntry } from '@/api/types';
import MyListScreen from '@/app/(tabs)/journal';
import { useJournal } from '@/hooks/use-journal';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    // Wrapped: the screen imports expo-router before these consts are assigned.
    router: {
      push: (...args: unknown[]) => mockPush(...args),
      navigate: (...args: unknown[]) => mockNavigate(...args),
    },
    // Runs like a mount effect: the screen "gains focus" once when it renders.
    useFocusEffect: (callback: () => void) => useEffect(() => callback(), [callback]),
  };
});
jest.mock('@/hooks/use-journal', () => ({ useJournal: jest.fn() }));

const mockReload = jest.fn();

const arbys: JournalEntry = {
  id: 'e1',
  place_id: 'p1',
  name: "Arby's",
  status: 'tried',
  notes: '',
};
const baha: JournalEntry = {
  id: 'e2',
  place_id: 'p2',
  name: 'Baha Burger',
  status: 'want_to_try',
  notes: '',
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

beforeEach(() => {
  jest.clearAllMocks();
});

test('shows the entries with their status', async () => {
  journal({ entries: [arbys, baha] });
  await render(<MyListScreen />);

  expect(screen.getByText("Arby's")).toBeOnTheScreen();
  expect(screen.getByText('Visited')).toBeOnTheScreen();
  expect(screen.getByText('Baha Burger')).toBeOnTheScreen();
  expect(screen.getByText('Interested')).toBeOnTheScreen();
});

test('opens the detail screen for an entry', async () => {
  journal({ entries: [arbys] });
  await render(<MyListScreen />);

  await fireEvent.press(screen.getByText("Arby's"));

  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/restaurant/[placeId]',
    params: { placeId: 'p1', name: "Arby's" },
  });
});

test('filters entries with the search box', async () => {
  journal({ entries: [arbys, baha] });
  await render(<MyListScreen />);

  await fireEvent.changeText(screen.getByPlaceholderText('Search your journal...'), 'baha');

  expect(screen.queryByText("Arby's")).not.toBeOnTheScreen();
  expect(screen.getByText('Baha Burger')).toBeOnTheScreen();
});

test('says when the search matches nothing', async () => {
  journal({ entries: [arbys] });
  await render(<MyListScreen />);

  await fireEvent.changeText(screen.getByPlaceholderText('Search your journal...'), 'sushi');

  expect(screen.getByText('No matching restaurants found.')).toBeOnTheScreen();
});

test('shows a spinner while loading', async () => {
  journal({ loading: true });
  await render(<MyListScreen />);

  expect(screen.getByLabelText('Loading journal')).toBeOnTheScreen();
});

test('shows the empty state', async () => {
  journal({ entries: [] });
  await render(<MyListScreen />);

  expect(screen.getByText('Your journal is empty.')).toBeOnTheScreen();
});

test('shows the error and retries', async () => {
  journal({ error: 'Database unavailable' });
  await render(<MyListScreen />);
  mockReload.mockClear();

  expect(screen.getByText('Database unavailable')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));

  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('asks a signed-out user to log in', async () => {
  journal({ signedIn: false });
  await render(<MyListScreen />);

  expect(screen.getByText('Log in to see your journal')).toBeOnTheScreen();
  expect(screen.queryByPlaceholderText('Search your journal...')).not.toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));

  expect(mockPush).toHaveBeenCalledWith('/login');
});

test('reloads when the screen gains focus', async () => {
  journal({ entries: [arbys] });
  await render(<MyListScreen />);

  expect(mockReload).toHaveBeenCalled();
});

test('sends the user to the map to add an entry', async () => {
  journal({ entries: [arbys] });
  await render(<MyListScreen />);

  await fireEvent.press(screen.getByRole('button', { name: 'Find a restaurant on the map' }));

  expect(mockNavigate).toHaveBeenCalledWith('/');
});
