import { fetch } from '@tauri-apps/plugin-http';
import type { MasonryMaterialPage } from './masonry-material-catalog-api';
import type { MasonryMaterial } from './masonry-material-types';

const lanHost = import.meta.env.VITE_TAURI_LAN_HOST;
export const TAURI_API_ORIGIN = `http://${lanHost}:3000`;
export const TAURI_MINIO_ORIGIN = `http://${lanHost}:9000`;

async function request(
  path: string,
  query: Record<string, number | boolean | undefined>,
  method: 'GET' | 'POST',
  signal?: AbortSignal,
): Promise<Response> {
  const url = new URL(`/api/masonry-materials/${path}`, TAURI_API_ORIGIN);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const response = await fetch(url, {
    method,
    signal,
    connectTimeout: 5000,
    maxRedirections: 0,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Веб-сервис вернул HTTP ${response.status}.`);
  return response;
}

export async function requestTauriMasonryMaterialPage(
  page: number,
  limit: number,
  maxConsumption: number,
  signal: AbortSignal,
): Promise<MasonryMaterialPage> {
  const response = await request('page', { page, limit, maxConsumption }, 'GET', signal);
  return response.json();
}

export async function prepareTauriMasonryMaterialFeed(): Promise<void> {
  await request('feed/session', {}, 'POST');
}

export async function requestTauriMasonryMaterialFeedItem(
  id: number | undefined,
  next: boolean,
  signal: AbortSignal,
): Promise<MasonryMaterial> {
  const response = await request('feed', { id, next: next || undefined }, 'GET', signal);
  return response.json();
}
