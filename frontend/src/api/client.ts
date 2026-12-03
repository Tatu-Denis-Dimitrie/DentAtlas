/**
 * Thin typed client for the ASP.NET Core API (docs/SPEC.md §4).
 * All requests are relative (`/api/...`): in dev Vite proxies them to the backend, in production the backend serves the SPA.
 */
import type { Dentition, HealthInfo, Overview, QuizQuestion, Tooth, ToothLayer } from '../types';

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { signal, headers: { Accept: 'application/json' } });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError(0, 'Serverul nu poate fi contactat. Verifică dacă backend-ul rulează.');
  }
  if (!res.ok) {
    throw new ApiError(res.status, `Cererea către /api${path} a eșuat (HTTP ${res.status}).`);
  }
  return (await res.json()) as T;
}

export const api = {
  /** All teeth of a dentition (default permanent), ordered by FDI number. */
  teeth: (dentition: Dentition | 'all' = 'permanent', signal?: AbortSignal) =>
    getJson<Tooth[]>(`/teeth?dentition=${dentition}`, signal),
  tooth: (fdi: number, signal?: AbortSignal) => getJson<Tooth>(`/teeth/${fdi}`, signal),
  layers: (signal?: AbortSignal) => getJson<ToothLayer[]>('/layers', signal),
  overview: (signal?: AbortSignal) => getJson<Overview>('/overview', signal),
  /** Random sample of quiz questions. */
  quiz: (count = 8, signal?: AbortSignal) => getJson<QuizQuestion[]>(`/quiz?count=${count}`, signal),
  health: (signal?: AbortSignal) => getJson<HealthInfo>('/health', signal),
};
