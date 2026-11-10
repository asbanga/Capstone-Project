import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api/types';
import RegisterScreen from '@/app/(auth)/register';
import { useAuth } from '@/context/auth-context';

const mockReplace = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, back: mockBack }),
}));
jest.mock('@/context/auth-context', () => ({ useAuth: jest.fn() }));

const mockRegister = jest.fn();

async function submitValidForm() {
  await fireEvent.changeText(screen.getByLabelText('Display name'), 'Jane');
  await fireEvent.changeText(screen.getByLabelText('Email'), 'jane@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'secret123');
  await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'secret123');
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue({
    user: null,
    isLoading: false,
    login: jest.fn(),
    register: mockRegister,
    logout: jest.fn(),
  });
});

test('creates the account and goes to the tabs', async () => {
  mockRegister.mockResolvedValue(undefined);
  await render(<RegisterScreen />);

  await submitValidForm();

  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  expect(mockRegister).toHaveBeenCalledWith('jane@example.com', 'secret123', 'Jane');
});

test('shows the backend error and stays on the screen', async () => {
  mockRegister.mockRejectedValue(new ApiError(409, 'An account with that email already exists'));
  await render(<RegisterScreen />);

  await submitValidForm();

  expect(await screen.findByText('An account with that email already exists')).toBeOnTheScreen();
  expect(mockReplace).not.toHaveBeenCalled();
});

test('shows a generic message for unexpected errors', async () => {
  mockRegister.mockRejectedValue(new Error('boom'));
  await render(<RegisterScreen />);

  await submitValidForm();

  expect(await screen.findByText('Something went wrong. Please try again.')).toBeOnTheScreen();
});

test('the log in link goes back to Log In', async () => {
  await render(<RegisterScreen />);

  await fireEvent.press(screen.getByText('Already have an account? Log in'));

  expect(mockBack).toHaveBeenCalled();
});
