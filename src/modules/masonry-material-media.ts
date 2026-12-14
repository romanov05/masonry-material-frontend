import { MASONRY_MATERIAL_TAURI_MODE } from './masonry-material-defaults';
import { TAURI_MINIO_ORIGIN } from './masonry-material-tauri-api';

// бэкенд отдаёт полный адрес MinIO (http://localhost:9000/masonry-material-media/…);
// путь без хоста загружается через прокси vite
const MASONRY_MATERIAL_MEDIA_URL = /^https?:\/\/[^/]+(\/masonry-material-media\/.+)$/;

export const getMasonryMaterialMediaUrl = (url: string | null, defaultUrl: string): string => {
  if (!url) {
    return defaultUrl;
  }
  const minioPath = url.match(MASONRY_MATERIAL_MEDIA_URL)?.[1];
  if (!minioPath) return url;
  return MASONRY_MATERIAL_TAURI_MODE ? TAURI_MINIO_ORIGIN + minioPath : minioPath;
};
