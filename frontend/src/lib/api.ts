import { useAuthStore } from './store';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function apiFetch(path: string, options: RequestInit = {}): Promise<any> {
  const store = useAuthStore.getState();
  const headers = new Headers(options.headers || {});

  if (store.accessToken) {
    headers.set('Authorization', `Bearer ${store.accessToken}`);
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  let response = await fetch(url, { ...options, headers });

  // Handle unauthorized/expired access token: attempt refresh token rotation
  if (response.status === 401 && store.refreshToken) {
    try {
      const refreshResponse = await fetch(`${API_BASE_URL}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: store.refreshToken }),
      });

      if (refreshResponse.ok) {
        const data = await refreshResponse.json();
        store.setAuth(data.user, data.accessToken, data.refreshToken);

        // Retry the original request with new token
        headers.set('Authorization', `Bearer ${data.accessToken}`);
        response = await fetch(url, { ...options, headers });
      } else {
        store.logout();
      }
    } catch (e) {
      store.logout();
    }
  }

  // Parse response
  const responseText = await response.text();
  let data: any = null;
  try {
    data = JSON.parse(responseText);
  } catch (e) {
    data = responseText;
  }

  if (!response.ok) {
    const message = (data && data.message) || 'An error occurred';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  return data;
}
