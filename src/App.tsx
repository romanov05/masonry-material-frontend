import { useEffect, useState, type FC } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import { MasonryMaterialLayout } from './MasonryMaterialLayout';
import { MasonryMaterialTilesPage } from './pages/MasonryMaterialTilesPage';
import { MasonryMaterialFeedPage } from './pages/MasonryMaterialFeedPage';
import { MasonryMaterialDraftPage } from './pages/MasonryMaterialDraftPage';
import { MasonryMaterialLoginPage } from './pages/MasonryMaterialLoginPage';
import { MASONRY_MATERIAL_ROUTES } from './masonry-material-routes';
import { MASONRY_MATERIAL_PAGES_MODE } from './modules/masonry-material-defaults';
import { setMasonryMaterialUser } from './slices/masonryMaterialUserSlice';
import { useMasonryMaterialDispatch, useMasonryMaterialSelector } from './store';

export const App: FC = () => {
  const dispatch = useMasonryMaterialDispatch();
  const isAuthenticated = useMasonryMaterialSelector(
    (state) => state.masonryMaterialUser.isAuthenticated,
  );
  const [sessionReady, setSessionReady] = useState(MASONRY_MATERIAL_PAGES_MODE);

  useEffect(() => {
    if (MASONRY_MATERIAL_PAGES_MODE) return;

    const request = new AbortController();
    void api.users.getCurrentUser({ signal: request.signal, timeout: 5000 })
      .then(({ data }) => {
        if (!request.signal.aborted) dispatch(setMasonryMaterialUser(data.fullName));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!request.signal.aborted) setSessionReady(true);
      });
    return () => request.abort();
  }, [dispatch]);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<MasonryMaterialLayout />}>
          <Route path={MASONRY_MATERIAL_ROUTES.TILES} element={<MasonryMaterialTilesPage />} />
          <Route path={MASONRY_MATERIAL_ROUTES.FEED} element={<MasonryMaterialFeedPage />} />
          <Route
            path={MASONRY_MATERIAL_ROUTES.DRAFT}
            element={isAuthenticated ? <MasonryMaterialDraftPage /> : sessionReady ? (
              <Navigate to={MASONRY_MATERIAL_ROUTES.TILES} replace />
            ) : null}
          />
          <Route path={MASONRY_MATERIAL_ROUTES.LOGIN} element={<MasonryMaterialLoginPage />} />
          <Route path="*" element={<Navigate to={MASONRY_MATERIAL_ROUTES.TILES} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};
