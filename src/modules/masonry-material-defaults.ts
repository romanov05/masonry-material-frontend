export const MASONRY_MATERIAL_TAURI_MODE = import.meta.env.MODE === 'tauri';
export const MASONRY_MATERIAL_PAGES_MODE = import.meta.env.MODE === 'pages';

// Файлы из public находятся внутри /masonry-material-frontend/ при публикации в Pages.
export const MASONRY_MATERIAL_DEFAULT_IMAGE = `${import.meta.env.BASE_URL}masonry-material-default-image.png`;
export const MASONRY_MATERIAL_DEFAULT_VIDEO = `${import.meta.env.BASE_URL}masonry-material-default-video.mp4`;

// максимальное значение ползунка «Расход до», шт./м³
export const MASONRY_MATERIAL_MAX_CONSUMPTION = 1000;
