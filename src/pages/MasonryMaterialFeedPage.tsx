import { useEffect, useRef, useState, type FC } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MASONRY_MATERIAL_DEFAULT_VIDEO } from '../modules/masonry-material-defaults';
import { getMasonryMaterialMediaUrl } from '../modules/masonry-material-media';
import { MASONRY_MATERIAL_ROUTES } from '../masonry-material-routes';
import { useMasonryMaterialDispatch, useMasonryMaterialSelector } from '../store';
import { getMasonryMaterialFeedItem, setMasonryMaterialLike } from '../slices/masonryMaterialSlice';

const MASONRY_MATERIAL_HEART_PATH =
  'M12 21s-6.716-4.35-9.428-8.485C.774 9.79 1.5 6 4.5 4.5 7 3.25 9.5 4 12 7c2.5-3 5-3.75 7.5-2.5 3 1.5 3.726 5.29 1.928 8.015C18.716 16.65 12 21 12 21z';

export const MasonryMaterialFeedPage: FC = () => {
  const [searchParams] = useSearchParams();
  const rawId = searchParams.get('id');
  const id = rawId === null ? undefined : Number(rawId);
  const next = searchParams.get('next') === 'true';
  const navigate = useNavigate();
  const dispatch = useMasonryMaterialDispatch();
  const { feedItem, feedRequestId, loading } = useMasonryMaterialSelector((state) => state.masonryMaterial);
  const material = id === undefined || feedItem?.id === id ? feedItem : null;
  const busy = loading || feedRequestId !== null;
  const isAuthenticated = useMasonryMaterialSelector(
    (state) => state.masonryMaterialUser.isAuthenticated,
  );
  const [expanded, setExpanded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [nextError, setNextError] = useState(false);
  const advance = useRef<{ abort: () => void } | null>(null);

  useEffect(() => {
    setExpanded(false);
    setLoadError(false);
    setNextError(false);
    if (id !== undefined && (!Number.isSafeInteger(id) || id < 1)) {
      setLoadError(true);
      return;
    }

    let active = true;
    const request = dispatch(getMasonryMaterialFeedItem({ id, next: id === undefined }));
    void request.unwrap().then((item) => {
      if (!active) return;

      if (!item) {
        setLoadError(true);
      } else if (id === undefined) {
        const query = next ? `id=${item.id}&next=true` : `id=${item.id}`;
        navigate(`${MASONRY_MATERIAL_ROUTES.FEED}?${query}`, { replace: true });
      }
    }).catch(() => {
      if (active) setLoadError(true);
    });

    return () => {
      active = false;
      request.abort();
      advance.current?.abort();
      advance.current = null;
    };
  }, [dispatch, id, navigate, next, isAuthenticated]);

  const handleNext = async () => {
    if (!material || advance.current) return;

    setNextError(false);
    const request = dispatch(getMasonryMaterialFeedItem(
      next ? { id: material.id, next: true } : { next: true, selectedId: material.id },
    ));
    advance.current = request;
    try {
      const item = await request.unwrap();
      if (advance.current !== request) return;

      if (item) {
        navigate(`${MASONRY_MATERIAL_ROUTES.FEED}?id=${item.id}&next=true`);
      } else {
        setNextError(true);
      }
    } catch {
      if (advance.current === request) setNextError(true);
    } finally {
      if (advance.current === request) advance.current = null;
    }
  };

  if (loadError || !material) {
    return (
      <div className="masonry-material-feed masonry-material-feed--empty">
        {loadError ? <p>Не удалось открыть карточку.</p> : <Spinner animation="border" variant="light" />}
      </div>
    );
  }

  const videoSrc = getMasonryMaterialMediaUrl(material.videoUrl, MASONRY_MATERIAL_DEFAULT_VIDEO);
  // лайк ставит и снимает только авторизованный пользователь
  const handleLike = () => {
    dispatch(setMasonryMaterialLike({ id: material.id, value: material.isLiked === 1 ? 0 : 1 }));
  };

  return (
    <section className="masonry-material-feed" aria-label="Лента">
      <video
        key={videoSrc}
        className="masonry-material-feed__video"
        src={videoSrc}
        autoPlay
        loop
        muted
        playsInline
      />

      <div className="masonry-material-feed__overlay">
        <div className="masonry-material-feed__side">
          <div className="masonry-material-feed__fields">
            <div>
              Раствор:
              <br />
              {material.mortarPerM3 ?? '—'} м³/м³
            </div>
            <div>
              Расход:
              <br />
              {material.consumptionPerM3 ?? '—'} шт./м³
            </div>
          </div>

          <div className="masonry-material-feed__actions">
            {isAuthenticated ? (
              <Button
                variant="link"
                className={`masonry-material-icon-btn${
                  material.isLiked === 1 ? ' masonry-material-icon-btn--liked' : ''
                }`}
                aria-label="Лайк"
                disabled={busy}
                onClick={handleLike}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d={MASONRY_MATERIAL_HEART_PATH} />
                </svg>
                <span className="masonry-material-like-count">{material.likesCount}</span>
              </Button>
            ) : (
              <div className="masonry-material-icon-btn" aria-label="Лайки">
                <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d={MASONRY_MATERIAL_HEART_PATH} />
                </svg>
                <span className="masonry-material-like-count">{material.likesCount}</span>
              </div>
            )}

            <Button
              variant="link"
              className="masonry-material-icon-btn masonry-material-icon-btn--next"
              aria-label="Следующий"
              disabled={busy}
              onClick={handleNext}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </Button>
          </div>
        </div>

        <div className="masonry-material-feed__text">
          {nextError && <p role="status">Не удалось открыть следующую карточку.</p>}
          <h2 className="masonry-material-feed__title">{material.name}</h2>
          <p
            className={`masonry-material-feed__description${
              expanded ? ' masonry-material-feed__description--expanded' : ''
            }`}
          >
            {material.shortDescription}
          </p>
          <button
            type="button"
            className="masonry-material-desc-toggle"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'меньше' : 'больше'}
          </button>
        </div>
      </div>
    </section>
  );
};
