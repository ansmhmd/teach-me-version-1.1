import type { z } from 'zod';
import { env } from '@/config/env';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

type FetchOptions<T> = Omit<RequestInit, 'signal'> & {
  schema?: z.ZodType<T>;
  timeoutMs?: number;
  signal?: AbortSignal;
};

export async function apiFetch<T>(path: string, options: FetchOptions<T> = {}): Promise<T> {
  const { schema, timeoutMs = 8000, signal, headers, ...init } = options;
  const controller = new AbortController();
  const forwardAbort = () => controller.abort(signal?.reason);
  if (signal?.aborted) forwardAbort();
  else signal?.addEventListener('abort', forwardAbort, { once: true });

  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), timeoutMs);

  try {
    const response = await fetch(`${env.VITE_API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...headers },
    });

    if (!response.ok) {
      let code = `HTTP_${response.status}`;
      let message = `Request failed with status ${response.status}`;
      try {
        const body: unknown = await response.json();
        if (body && typeof body === 'object') {
          const record = body as Record<string, unknown>;
          if (typeof record.code === 'string') code = record.code;
          if (typeof record.message === 'string') message = record.message;
        }
      } catch {
        // Non-JSON error bodies still produce a typed error.
      }
      throw new ApiError(code, response.status, message);
    }

    const payload: unknown = response.status === 204 ? null : await response.json();
    if (!schema) return payload as T;
    const parsed = schema.safeParse(payload);
    if (!parsed.success) throw new ApiError('INVALID_RESPONSE', response.status, 'The server returned unexpected data.');
    return parsed.data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}
