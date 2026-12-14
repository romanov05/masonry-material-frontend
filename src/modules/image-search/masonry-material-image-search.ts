import type { AppDispatch, RootState } from '../../store';
import { cacheTextEmbeddings } from '../../slices/masonryMaterialEmbeddingsSlice';
import type { MasonryMaterial } from '../masonry-material-types';
import type { SearchImage, SiglipRequest, SiglipResponse } from './siglip-messages';

export const IMAGE_SEARCH_THRESHOLD = 0.09;
export const IMAGE_SEARCH_TOP_K = 5;

type MatchedMaterial = { material: MasonryMaterial; similarity: number };
export interface ImageSearchResult {
  matches: MatchedMaterial[];
  candidateCount: number;
  cachedTextCount: number;
  computedTextCount: number;
}

let siglipWorker: Worker | undefined;
// Запросы выполняются по очереди, чтобы каждый заново проверял уже заполненный Redux-кэш.
let searchQueue = Promise.resolve();

async function decodePhoto(file: File): Promise<SearchImage> {
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const scale = Math.min(1, 1024 / Math.max(photo.naturalWidth, photo.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Не удалось прочитать фотографию.');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return {
      pixels: context.getImageData(0, 0, canvas.width, canvas.height).data,
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function embed(request: SiglipRequest, setProgress: (message: string) => void) {
  const worker = siglipWorker ??= new Worker(new URL('./siglip.worker.ts', import.meta.url), { type: 'module' });

  return new Promise<Extract<SiglipResponse, { type: 'ready' }>>((resolve, reject) => {
    const finish = () => {
      worker.onmessage = null;
      worker.onerror = null;
    };
    worker.onmessage = (event: MessageEvent<SiglipResponse>) => {
      const result = event.data;
      if (result.type === 'progress') {
        setProgress(result.message);
        return;
      }

      finish();
      if (result.type === 'ready') resolve(result);
      else reject(new Error(result.message));
    };
    worker.onerror = (error) => {
      finish();
      worker.terminate();
      siglipWorker = undefined;
      reject(new Error(error.message || 'Не удалось запустить SigLIP.'));
    };
    worker.postMessage(request, [request.image.pixels.buffer as ArrayBuffer]);
  });
}

function cosineSimilarity(image: number[], text: number[]): number {
  let dotProduct = 0;
  let imageNorm = 0;
  let textNorm = 0;
  for (let index = 0; index < image.length; index += 1) {
    dotProduct += image[index] * text[index];
    imageNorm += image[index] ** 2;
    textNorm += text[index] ** 2;
  }
  return imageNorm && textNorm ? dotProduct / Math.sqrt(imageNorm * textNorm) : 0;
}

export const searchMasonryMaterialsByImage = (
  file: File,
  currentPage: MasonryMaterial[],
  setProgress: (message: string) => void,
  signal: AbortSignal,
) => (dispatch: AppDispatch, getState: () => RootState): Promise<ImageSearchResult> => {
  const search = searchQueue.then(async () => {
    if (signal.aborted) throw new DOMException('Поиск отменён.', 'AbortError');
    const candidates = currentPage.flatMap((material) => {
      const description = material.shortDescriptionEn?.trim();
      return description ? [{ material, description }] : [];
    });
    if (candidates.length === 0) throw new Error('У карточек на странице отсутствуют английские описания.');
    const descriptions = [...new Set(candidates.map(({ description }) => description))];
    const cached = getState().masonryMaterialEmbeddings;
    const missing = descriptions.filter((description) => !cached[description]);

    const image = await decodePhoto(file);
    if (signal.aborted) throw new DOMException('Поиск отменён.', 'AbortError');
    const { imageVector, textVectors } = await embed({ descriptions: missing, image }, setProgress);
    if (missing.length > 0) {
      dispatch(cacheTextEmbeddings(missing.map((description, index) => ({ description, vector: textVectors[index] }))));
    }
    const textCache = getState().masonryMaterialEmbeddings;
    const matches = candidates
      .map(({ material, description }) => ({ material, similarity: cosineSimilarity(imageVector, textCache[description]!) }))
      .filter(({ similarity }) => similarity >= IMAGE_SEARCH_THRESHOLD)
      .sort((left, right) => right.similarity - left.similarity || left.material.id - right.material.id)
      .slice(0, IMAGE_SEARCH_TOP_K);

    return {
      matches,
      candidateCount: candidates.length,
      cachedTextCount: descriptions.length - missing.length,
      computedTextCount: missing.length,
    };
  });

  searchQueue = search.then(() => undefined, () => undefined);
  return search;
};
