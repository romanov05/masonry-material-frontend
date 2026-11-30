import { useEffect, useState, type FC } from 'react';
import { Spinner } from 'react-bootstrap';
import { MasonryMaterialCard } from '../components/MasonryMaterialCard';
import { MasonryMaterialConsumptionFilter } from '../components/MasonryMaterialConsumptionFilter';
import { MASONRY_MATERIAL_MAX_CONSUMPTION } from '../modules/masonry-material-defaults';
import { useMasonryMaterialDispatch, useMasonryMaterialSelector } from '../store';
import {
  deleteMasonryMaterial,
  getMasonryMaterialList,
  setMasonryMaterialMaxConsumption,
} from '../slices/masonryMaterialSlice';

function getMasonryMaterialColumnLimit(): 1 | 2 | 3 {
  const diagonal = Math.hypot(window.innerWidth, window.innerHeight);
  if (diagonal < 640) return 1;
  if (diagonal >= 1120) return 3;
  return 2;
}

export const MasonryMaterialTilesPage: FC = () => {
  const dispatch = useMasonryMaterialDispatch();
  const [columnLimit, setColumnLimit] = useState(getMasonryMaterialColumnLimit);
  const { maxConsumption, materials, loading } = useMasonryMaterialSelector(
    (state) => state.masonryMaterial,
  );
  const isAuthenticated = useMasonryMaterialSelector(
    (state) => state.masonryMaterialUser.isAuthenticated,
  );

  // загрузка услуг с текущим фильтром при открытии страницы
  useEffect(() => {
    dispatch(getMasonryMaterialList());
  }, [dispatch]);

  useEffect(() => {
    const updateColumnLimit = () => setColumnLimit(getMasonryMaterialColumnLimit());
    window.addEventListener('resize', updateColumnLimit);
    return () => window.removeEventListener('resize', updateColumnLimit);
  }, []);

  return (
    <div className="masonry-material-tiles">
      <h1 className="masonry-material-tiles__title">Фильтрация: расход (в шт./м³) до</h1>

      <MasonryMaterialConsumptionFilter
        value={maxConsumption}
        max={MASONRY_MATERIAL_MAX_CONSUMPTION}
        loading={loading}
        onChange={(value) => dispatch(setMasonryMaterialMaxConsumption(value))}
        onSearch={() => dispatch(getMasonryMaterialList())}
      />

      {loading && materials.length === 0 ? (
        <div className="masonry-material-loader">
          <Spinner animation="border" />
        </div>
      ) : materials.length === 0 ? (
        <p className="masonry-material-tiles__empty">Ничего не найдено</p>
      ) : (
        <div className="masonry-material-tiles__grid" data-column-limit={columnLimit}>
          {materials.map((material) => (
            <MasonryMaterialCard
              key={material.id}
              material={material}
              canDelete={isAuthenticated && material.isMine === 1}
              loading={loading}
              onDelete={(id) => dispatch(deleteMasonryMaterial(id))}
            />
          ))}
        </div>
      )}
    </div>
  );
};
