import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MasonryMaterialLayout } from './MasonryMaterialLayout';
import { MASONRY_MATERIAL_ROUTES } from './masonry-material-routes';
import { MasonryMaterialFeedPage } from './pages/MasonryMaterialFeedPage';
import { MasonryMaterialTilesPage } from './pages/MasonryMaterialTilesPage';

export function MasonryMaterialTauriApp() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<MasonryMaterialLayout />}>
          <Route path={MASONRY_MATERIAL_ROUTES.TILES} element={<MasonryMaterialTilesPage />} />
          <Route path={MASONRY_MATERIAL_ROUTES.FEED} element={<MasonryMaterialFeedPage />} />
          <Route path="*" element={<Navigate to={MASONRY_MATERIAL_ROUTES.TILES} replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
