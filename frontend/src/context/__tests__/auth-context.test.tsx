import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { login as apiLogin } from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import { ApiError } from '@/api/types';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { getToken, getUser, removeToken, removeUser, saveToken, saveUser } from '@/utils/storage';

jest.mock('@/api/auth', () => ({ login: jest.fn(), register: jest.fn() }));
jest.mock('@/api/client', () => ({ setUnauthorizedHandler: jest.fn() }));
jest.mock('@/utils/storage', () => ({
  getToken: jest.fn(),
  getUser: jest.fn(),
  saveToken: jest.fn(),
  saveUser: jest.fn(),
  removeToken: jest.fn(),
  removeUser: jest.fn(),
}));

const jane = { id: 'u_1', email: 'jane@example.com', display_name: 'Jane' };

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

async function renderAuth() {
  const hook = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getToken).mockResolvedValue(null);
  jest.mocked(getUser).mockResolvedValue(null);
});

test('starts logged out when nothing is saved', async () => {
  const { result } = await renderAuth();

  expect(result.current.user).toBeNull();
});

test('restores the saved session on startup', async () => {
  jest.mocked(getToken).mockResolvedValue('saved-token');
  jest.mocked(getUser).mockResolvedValue(jane);

  const { result } = await renderAuth();

  expect(result.current.user).toEqual(jane);
});

test('login saves the token and user', async () => {
  jest.mocked(apiLogin).mockResolvedValue({ user: jane, access_token: 'new-token' });
  const { result } = await renderAuth();

  await act(() => result.current.login('jane@example.com', 'secret123'));

  expect(saveToken).toHaveBeenCalledWith('new-token');
  expect(saveUser).toHaveBeenCalledWith(jane);
  expect(result.current.user).toEqual(jane);
});

test('a failed login throws and stays logged out', async () => {
  jest.mocked(apiLogin).mockRejectedValue(new ApiError(401, 'Invalid email or password'));
  const { result } = await renderAuth();

  await expect(result.current.login('jane@example.com', 'wrong')).rejects.toThrow(
    'Invalid email or password',
  );
  expect(saveToken).not.toHaveBeenCalled();
  expect(result.current.user).toBeNull();
});

test('logout clears the token and user', async () => {
  jest.mocked(getToken).mockResolvedValue('saved-token');
  jest.mocked(getUser).mockResolvedValue(jane);
  const { result } = await renderAuth();

  await act(() => result.current.logout());

  expect(removeToken).toHaveBeenCalled();
  expect(removeUser).toHaveBeenCalled();
  expect(result.current.user).toBeNull();
});

test('a 401 from the API client logs out', async () => {
  jest.mocked(getToken).mockResolvedValue('saved-token');
  jest.mocked(getUser).mockResolvedValue(jane);
  const { result } = await renderAuth();

  const handler = jest.mocked(setUnauthorizedHandler).mock.calls.at(-1)?.[0];
  await act(async () => handler?.());

  await waitFor(() => expect(result.current.user).toBeNull());
  expect(removeToken).toHaveBeenCalled();
});
