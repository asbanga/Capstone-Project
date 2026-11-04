import { apiRequest, setUnauthorizedHandler } from '@/api/client';
import { ApiError } from '@/api/types';
import { getToken } from '@/utils/storage';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { apiBaseUrl: 'http://test.local/api/v1' } } },
}));
jest.mock('@/utils/storage', () => ({ getToken: jest.fn() }));

const mockGetToken = getToken as jest.MockedFunction<typeof getToken>;
const mockFetch = jest.fn();
globalThis.fetch = mockFetch;

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

// Awaits a request that should fail and returns what it threw.
async function caught(request: Promise<unknown>): Promise<ApiError> {
  try {
    await request;
  } catch (e) {
    return e as ApiError;
  }
  throw new Error('Expected the request to fail');
}

beforeEach(() => {
  mockFetch.mockReset();
  mockGetToken.mockReset().mockResolvedValue(null);
  setUnauthorizedHandler(null);
});

test('sends JSON to the base URL and returns the parsed body', async () => {
  mockFetch.mockResolvedValue(jsonResponse(200, { ok: true }));

  const result = await apiRequest('/auth/login', { method: 'POST', body: { a: 1 }, auth: false });

  expect(result).toEqual({ ok: true });
  const [url, init] = mockFetch.mock.calls[0];
  expect(url).toBe('http://test.local/api/v1/auth/login');
  expect(init.method).toBe('POST');
  expect(init.body).toBe('{"a":1}');
  expect(init.headers['Content-Type']).toBe('application/json');
});

test('adds the Bearer header when a token is stored', async () => {
  mockGetToken.mockResolvedValue('abc');
  mockFetch.mockResolvedValue(jsonResponse(200, {}));

  await apiRequest('/journal');

  expect(mockFetch.mock.calls[0][1].headers.Authorization).toBe('Bearer abc');
});

test('skips the token when auth is false', async () => {
  mockGetToken.mockResolvedValue('abc');
  mockFetch.mockResolvedValue(jsonResponse(200, {}));

  await apiRequest('/auth/login', { method: 'POST', body: {}, auth: false });

  expect(mockGetToken).not.toHaveBeenCalled();
  expect(mockFetch.mock.calls[0][1].headers.Authorization).toBeUndefined();
});

test('throws ApiError with the backend error message and status', async () => {
  mockFetch.mockResolvedValue(jsonResponse(401, { error: 'Invalid email or password' }));

  const error = await caught(apiRequest('/auth/login', { method: 'POST', body: {}, auth: false }));

  expect(error).toBeInstanceOf(ApiError);
  expect(error.status).toBe(401);
  expect(error.message).toBe('Invalid email or password');
});

test('falls back to a generic message when the error body is not JSON', async () => {
  mockFetch.mockResolvedValue({
    ok: false,
    status: 502,
    json: async () => {
      throw new SyntaxError('bad json');
    },
  });

  await expect(apiRequest('/journal')).rejects.toThrow('Request failed (502)');
});

test('returns undefined for 204 No Content', async () => {
  mockFetch.mockResolvedValue({ ok: true, status: 204, json: async () => null });

  await expect(apiRequest('/journal/j_1', { method: 'DELETE' })).resolves.toBeUndefined();
});

test('turns a network failure into ApiError with status 0', async () => {
  mockFetch.mockRejectedValue(new TypeError('Network request failed'));

  const error = await caught(apiRequest('/journal'));

  expect(error).toBeInstanceOf(ApiError);
  expect(error.status).toBe(0);
});

test('aborts the request after the timeout', async () => {
  jest.useFakeTimers();
  mockFetch.mockImplementation(
    (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );

  const request = caught(apiRequest('/journal'));
  await jest.advanceTimersByTimeAsync(10_000);
  const error = await request;

  expect(error).toBeInstanceOf(ApiError);
  expect(error.status).toBe(0);
  jest.useRealTimers();
});

test('calls the unauthorized handler on a 401 when a token was sent', async () => {
  const handler = jest.fn();
  setUnauthorizedHandler(handler);
  mockGetToken.mockResolvedValue('expired');
  mockFetch.mockResolvedValue(jsonResponse(401, { error: 'Not authenticated' }));

  await apiRequest('/journal').catch(() => {});

  expect(handler).toHaveBeenCalledTimes(1);
});

test('does not call the unauthorized handler for a failed login', async () => {
  const handler = jest.fn();
  setUnauthorizedHandler(handler);
  mockFetch.mockResolvedValue(jsonResponse(401, { error: 'Invalid email or password' }));

  await apiRequest('/auth/login', { method: 'POST', body: {}, auth: false }).catch(() => {});

  expect(handler).not.toHaveBeenCalled();
});
