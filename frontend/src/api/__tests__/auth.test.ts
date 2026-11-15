import { login, register } from '@/api/auth';
import { apiRequest } from '@/api/client';

jest.mock('@/api/client', () => ({ apiRequest: jest.fn() }));

const mockApiRequest = apiRequest as jest.MockedFunction<typeof apiRequest>;

const authResponse = {
  user: { id: 'u_1', email: 'jane@example.com', display_name: 'Jane' },
  access_token: 'token',
};

beforeEach(() => {
  mockApiRequest.mockReset().mockResolvedValue(authResponse);
});

test('login posts email and password without a token', async () => {
  await expect(login('jane@example.com', 'secret123')).resolves.toEqual(authResponse);

  expect(mockApiRequest).toHaveBeenCalledWith('/auth/login', {
    method: 'POST',
    body: { email: 'jane@example.com', password: 'secret123' },
    auth: false,
  });
});

test('register posts the contract fields without a token', async () => {
  await expect(register('jane@example.com', 'secret123', 'Jane')).resolves.toEqual(authResponse);

  expect(mockApiRequest).toHaveBeenCalledWith('/auth/register', {
    method: 'POST',
    body: { email: 'jane@example.com', password: 'secret123', display_name: 'Jane' },
    auth: false,
  });
});
