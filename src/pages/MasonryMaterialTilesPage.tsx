import { lazy, Suspense, useEffect, useRef, useState, type FC } from 'react';
import { Alert, Pagination, Spinner } from 'react-bootstrap';
import { MasonryMaterialCard } from '../components/MasonryMaterialCard';
import type { ImageSearchResult } from '../modules/image-search/masonry-material-image-search';
import { MasonryMaterialConsumptionFilter } from '../components/MasonryMaterialConsumptionFilter';
import { MASONRY_MATERIAL_PAGE_SIZE } from '../modules/masonry-material-catalog-api';
import { MASONRY_MATERIAL_MAX_CONSUMPTION, MASONRY_MATERIAL_TAURI_MODE } from '../modules/masonry-material-defaults';
import { useMasonryMaterialDispatch, useMasonryMaterialSelector } from '../store';
import {
  applyMasonryMaterialFilter,
  deleteMasonryMaterial,
  getMasonryMaterialList,
  setMasonryMaterialMaxConsumption,
  setMasonryMaterialPage,
} from '../slices/masonryMaterialSlice';

const MasonryMaterialImageSearch = import.meta.env.MODE === 'tauri'
  ? lazy(() => import('../components/MasonryMaterialImageSearch').then((module) => ({
      default: module.MasonryMaterialImageSearch,
    })))
  : () => null;

function getMasonryMaterialColumnLimit(): 1 | 2 | 3 {
  const diagonal = Math.hypot(window.innerWidth, window.innerHeight);
  if (diagonal < 680) return 1;
  if (diagonal >= 1200) return 3;
  return 2;
}

export const MasonryMaterialTilesPage: FC = () => {
  const dispatch = useMasonryMaterialDispatch();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [columnLimit, setColumnLimit] = useState(getMasonryMaterialColumnLimit);
  const [deleteError, setDeleteError] = useState(false);
  const [imageResult, setImageResult] = useState<ImageSearchResult | null>(null);
  const {
    maxConsumption, appliedMaxConsumption, materials, listRequestId, listError, listViewer, loading, page, total,
  } = useMasonryMaterialSelector((state) => state.masonryMaterial);
  const { isAuthenticated, login } = useMasonryMaterialSelector((state) => state.masonryMaterialUser);
  const busy = loading || listRequestId !== null;
  const lastPage = Math.max(1, Math.ceil(total / MASONRY_MATERIAL_PAGE_SIZE));

  useEffect(() => {
    const request = dispatch(getMasonryMaterialList({ page, maxConsumption: appliedMaxConsumption }));
    return () => request.abort();
  }, [dispatch, page, appliedMaxConsumption, isAuthenticated, login]);

  useEffect(() => {
    const updateColumnLimit = () => setColumnLimit(getMasonryMaterialColumnLimit());
    window.addEventListener('resize', updateColumnLimit);
    return () => window.removeEventListener('resize', updateColumnLimit);
  }, []);

  const onSearch = () => {
    setDeleteError(false);
    setImageResult(null);
    if (maxConsumption === appliedMaxConsumption && (page === 1 || MASONRY_MATERIAL_TAURI_MODE)) {
      void dispatch(getMasonryMaterialList({ page, maxConsumption }));
      return;
    }
    dispatch(applyMasonryMaterialFilter());
  };

  const onDelete = async (id: number) => {
    setDeleteError(false);
    try {
      await dispatch(deleteMasonryMaterial(id)).unwrap();
      await dispatch(getMasonryMaterialList({ page, maxConsumption: appliedMaxConsumption }));
    } catch {
      setDeleteError(true);
    }
  };

  const onPageChange = (nextPage: number) => {
    setImageResult(null);
    dispatch(setMasonryMaterialPage(nextPage));
    titleRef.current?.scrollIntoView({ block: 'start' });
  };

  const cards = imageResult?.matches ?? materials.map((material) => ({ material, similarity: undefined }));

  return (
    <div className="masonry-material-tiles">
      <h1 ref={titleRef} className="masonry-material-tiles__title">
        Фильтрация: расход (в шт./м³) до
      </h1>

      <MasonryMaterialConsumptionFilter
        value={maxConsumption}
        max={MASONRY_MATERIAL_MAX_CONSUMPTION}
        loading={busy}
        allowExactInput={MASONRY_MATERIAL_TAURI_MODE}
        onChange={(value) => dispatch(setMasonryMaterialMaxConsumption(value))}
        onSearch={onSearch}
      />

      {MASONRY_MATERIAL_TAURI_MODE && !busy && !listError && materials.length > 0 && (
        <Suspense fallback={<Spinner animation="border" role="status" aria-label="Загрузка поиска по фото" />}>
          <MasonryMaterialImageSearch page={page} materials={materials} onResult={setImageResult} />
        </Suspense>
      )}

      {deleteError && <Alert variant="danger">Не удалось удалить карточку.</Alert>}
      {listError ? (
        <Alert variant="danger">Не удалось загрузить список. Повторите поиск.</Alert>
      ) : busy && materials.length === 0 ? (
        <div className="masonry-material-loader">
          <Spinner animation="border" />
        </div>
      ) : materials.length === 0 ? (
        <p className="masonry-material-tiles__empty">Ничего не найдено</p>
      ) : (
        <>
          {imageResult ? (
            <p className="text-center mb-3" role="status">
              {imageResult.matches.length ? `Похожих карточек: ${imageResult.matches.length}` : 'Похожих карточек не найдено'}
              {` · Проверено на странице ${page}: ${imageResult.candidateCount}`}
            </p>
          ) : <div className="text-center mb-3">Найдено: {total.toLocaleString('ru-RU')}</div>}
          <div className="masonry-material-tiles__grid" data-column-limit={columnLimit} aria-busy={busy}>
            {cards.map(({ material, similarity }) => (
              <MasonryMaterialCard
                key={material.id}
                material={material}
                similarity={similarity}
                canDelete={!MASONRY_MATERIAL_TAURI_MODE && isAuthenticated && listViewer === login && material.isMine === 1}
                loading={busy}
                onDelete={onDelete}
              />
            ))}
          </div>
          {lastPage > 1 && (
            <Pagination
              className="masonry-material-pagination justify-content-center mt-3 mb-0"
              aria-label="Страницы каталога"
            >
              <Pagination.Prev
                aria-label="Предыдущая страница"
                disabled={busy || page <= 1}
                onClick={() => onPageChange(page - 1)}
              />
              <Pagination.Item active>{page} / {lastPage}</Pagination.Item>
              <Pagination.Next
                aria-label="Следующая страница"
                disabled={busy || page >= lastPage}
                onClick={() => onPageChange(page + 1)}
              />
            </Pagination>
          )}
        </>
      )}
    </div>
  );
};
