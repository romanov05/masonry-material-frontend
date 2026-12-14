import { api } from '../api';
import { MASONRY_MATERIAL_TAURI_MODE } from './masonry-material-defaults';
import { prepareTauriMasonryMaterialFeed } from './masonry-material-tauri-api';
import type { MasonryMaterial } from './masonry-material-types';

export const MASONRY_MATERIAL_PAGE_SIZE = 24;

export interface MasonryMaterialPage {
  data: MasonryMaterial[];
  page: number;
  limit: number;
  total: number;
}

export const requestMasonryMaterialPage = (
  page: number,
  maxConsumption: number,
  signal: AbortSignal,
) =>
  api.masonryMaterials.getPage({ page, limit: MASONRY_MATERIAL_PAGE_SIZE, maxConsumption }, { signal });

let feedSession: Promise<void> | undefined;

export function prepareMasonryMaterialFeed(): Promise<void> {
  feedSession ??= (MASONRY_MATERIAL_TAURI_MODE
    ? prepareTauriMasonryMaterialFeed()
    : api.masonryMaterials.prepareFeed({ timeout: 5000 }).then(() => undefined)
  ).catch((error: unknown) => {
    feedSession = undefined;
    throw error;
  });

  return feedSession;
}
