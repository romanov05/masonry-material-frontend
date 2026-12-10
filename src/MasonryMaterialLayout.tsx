import { useEffect, type FC } from 'react';
import { Outlet } from 'react-router-dom';
import { MasonryMaterialTabBar } from './components/MasonryMaterialTabBar';
import { prepareMasonryMaterialFeed } from './modules/masonry-material-catalog-api';
import { MASONRY_MATERIAL_PAGES_MODE } from './modules/masonry-material-defaults';

export const MasonryMaterialLayout: FC = () => {
  useEffect(() => {
    if (!MASONRY_MATERIAL_PAGES_MODE) {
      void prepareMasonryMaterialFeed().catch(() => undefined);
    }
  }, []);

  return (
    <div className="masonry-material-screen">
      <main className="masonry-material-content">
        <Outlet />
      </main>
      <MasonryMaterialTabBar />
    </div>
  );
};
