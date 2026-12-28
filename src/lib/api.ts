const configuredApiUrl = (import.meta.env.VITE_API_URL || '').trim();
const API_URL = /^https?:\/\//i.test(configuredApiUrl)
  ? configuredApiUrl.replace(/\/$/, '')
  : '';

export function apiUrl(path: string): string {
  if (!path.startsWith('/')) {
    throw new Error(`API path inválido: ${path}`);
  }

  // Production is served by the same deployment as the API. Keep admin/public
  // API calls same-origin in production; VITE_API_URL remains available for
  // local development and external API environments.
  if (import.meta.env.PROD) {
    return path;
  }

  return `${API_URL}${path}`;
}

export interface ApiResponse<T> {
  status: 'success' | 'error';
  data: T;
  message?: string;
}

/**
 * Same-origin aware fetch for API routes.
 * Sends cookies (HttpOnly session) and optional Authorization bearer.
 * On 401 from protected admin endpoints, clears the session and sends the user to /login.
 */
export async function apiFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers || {});
  const response = await fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    path.startsWith('/api/admin') &&
    path !== '/api/admin/login'
  ) {
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.assign('/login');
    }
  }

  return response;
}
