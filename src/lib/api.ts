import { refreshSession } from "@netlify/identity";

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string, string>) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body?.error ?? `Request failed (${res.status})`, res.status, body?.fields);
  return body as T;
}

export const trackShipment = (number: string) =>
  request<import("./types").PublicShipment>(`/api/track/${encodeURIComponent(number)}`);

/** Admin calls ride on the Netlify Identity session cookie; refresh it first if it is near expiry. */
export async function admin<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    await refreshSession();
  } catch {
    /* no session or Identity unavailable: the server answers 401 */
  }
  return request<T>(`/api/admin${path}`, init);
}
