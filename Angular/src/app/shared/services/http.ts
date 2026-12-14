import { isDevMode } from '@angular/core';

const API_URL = isDevMode() ? 'http://localhost:3000' : '/api';

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    return fail(response);
  }

  return response.json() as Promise<T>;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const init: RequestInit = {
    method: 'POST',
    credentials: 'include',
  };

  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, init);

  if (!response.ok) {
    return fail(response);
  }

  return response.json() as Promise<T>;
}

async function fail(response: Response): Promise<never> {
  let message = `Ошибка запроса (${response.status})`;

  try {
    const body = (await response.json()) as {
      message?: string | string[];
    };

    if (body.message) {
      message = Array.isArray(body.message)
        ? body.message.join(', ')
        : body.message;
    }
  } catch {
    // Тело ответа не JSON — оставляем общий текст ошибки.
  }

  throw new Error(message);
}
