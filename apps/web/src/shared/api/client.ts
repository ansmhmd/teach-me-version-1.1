const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1';
const isDemo = import.meta.env.VITE_DEMO_MODE === 'true';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (isDemo) {
      const { mockApiRequest } = await import('../../config/demo/api');
      return mockApiRequest<T>(options.method || 'GET', path, options.body, this.token || undefined);
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new ApiError(response.status, error.message || 'Request failed');
    }

    return response.json();
  }

  get<T>(path: string) { return this.request<T>(path); }
  post<T>(path: string, body: unknown) { return this.request<T>(path, { method: 'POST', body }); }
  put<T>(path: string, body: unknown) { return this.request<T>(path, { method: 'PUT', body }); }
  patch<T>(path: string, body: unknown) { return this.request<T>(path, { method: 'PATCH', body }); }
  delete<T>(path: string) { return this.request<T>(path, { method: 'DELETE' }); }

  async getHtml(path: string): Promise<string> {
    if (isDemo) {
      const { mockApiRequest } = await import('../../config/demo/api');
      const result = await mockApiRequest<any>('GET', path, undefined, this.token || undefined);
      return result?.receipt_html || '';
    }

    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const response = await fetch(`${API_BASE}${path}`, { headers });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new ApiError(response.status, error.message || 'Request failed');
    }
    return response.text();
  }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export const api = new ApiClient();
