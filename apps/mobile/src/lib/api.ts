
import { authClient } from '@/lib/auth-client';
import { apiUrl } from '@/lib/config';

type Parser<T> = {
  parse: (value: unknown) => T;
};

export class ApiRequestError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload: unknown) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.payload = payload;
  }
}

async function sendApiRequest(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  const cookie = await authClient.getCookie();
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (cookie) headers.set('Cookie', cookie);

  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    credentials: 'omit',
    headers,
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | ({ error?: string } & Record<string, unknown>)
      | null;
    throw new ApiRequestError(
      response.status,
      payload?.error ?? `Request failed with status ${response.status}`,
      payload,
    );
  }

  return response;
}

export async function apiRequest<T>(
  path: string,
  parser: Parser<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await sendApiRequest(path, init);

  const payload = (await response.json()) as unknown;
  return parser.parse(payload);
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await sendApiRequest(path, init);
  return (await response.json()) as T;
}

export async function apiCommand(path: string, init?: RequestInit): Promise<void> {
  await sendApiRequest(path, init);
}
