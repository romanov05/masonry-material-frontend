import {
  createAsyncThunk,
  createSlice,
  isFulfilled,
  isPending,
  isRejected,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { api } from '../api';
import {
  MASONRY_MATERIAL_PAGE_SIZE,
  prepareMasonryMaterialFeed,
  requestMasonryMaterialPage,
  type MasonryMaterialPage,
} from '../modules/masonry-material-catalog-api';
import { requestTauriMasonryMaterialFeedItem, requestTauriMasonryMaterialPage } from '../modules/masonry-material-tauri-api';
import type { RootState } from '../store';
import type { MasonryMaterial } from '../modules/masonry-material-types';
import {
  getMasonryMaterialMockFeedItem,
  getMasonryMaterialMockList,
} from '../modules/masonry-material-mock-api';
import {
  MASONRY_MATERIAL_MAX_CONSUMPTION,
  MASONRY_MATERIAL_PAGES_MODE,
  MASONRY_MATERIAL_TAURI_MODE,
} from '../modules/masonry-material-defaults';

interface MasonryMaterialState {
  maxConsumption: number; // фильтр плитки: расход до, шт./м³
  appliedMaxConsumption: number;
  page: number;
  total: number;
  listRequestId: string | null;
  listError: boolean;
  listViewer: string | null;
  materials: MasonryMaterial[];
  feedRequestId: string | null;
  feedItem: MasonryMaterial | null; // лента
  draft: MasonryMaterial | null; // черновик текущего пользователя
  loading: boolean; // идёт запрос — кнопки заблокированы
}

const initialState: MasonryMaterialState = {
  maxConsumption: MASONRY_MATERIAL_MAX_CONSUMPTION,
  appliedMaxConsumption: MASONRY_MATERIAL_MAX_CONSUMPTION,
  page: 1,
  total: 0,
  listRequestId: null,
  listError: false,
  listViewer: null,
  materials: [],
  feedRequestId: null,
  feedItem: null,
  draft: null,
  loading: false,
};

// rejectValue — HTTP-код ответа, 0 — ответа нет
const createMasonryMaterialThunk = createAsyncThunk.withTypes<{
  state: RootState;
  rejectValue: number;
}>();

const getMasonryMaterialErrorStatus = (error: unknown): number =>
  isAxiosError(error) ? (error.response?.status ?? 0) : 0;

// веб-сервис недоступен: нет ответа или ошибка прокси/сервера
const isMasonryMaterialServiceUnavailable = (status: number) => status === 0 || status >= 500;

export const getMasonryMaterialList = createMasonryMaterialThunk(
  'masonryMaterial/getList',
  async ({ page, maxConsumption }: { page: number; maxConsumption: number }, { getState, rejectWithValue, signal }) => {
    const { isAuthenticated, login } = getState().masonryMaterialUser;
    const viewer = isAuthenticated ? login : null;
    const offset = (page - 1) * MASONRY_MATERIAL_PAGE_SIZE;
    const mockPage = (): MasonryMaterialPage => {
      const materials = getMasonryMaterialMockList(maxConsumption);
      return {
        data: materials.slice(offset, offset + MASONRY_MATERIAL_PAGE_SIZE),
        page,
        limit: MASONRY_MATERIAL_PAGE_SIZE,
        total: materials.length,
      };
    };

    if (MASONRY_MATERIAL_PAGES_MODE) return { result: mockPage(), viewer: null };

    try {
      if (MASONRY_MATERIAL_TAURI_MODE) {
        const result = await requestTauriMasonryMaterialPage(page, MASONRY_MATERIAL_PAGE_SIZE, maxConsumption, signal);
        return { result, viewer: null };
      }
      const { data } = await requestMasonryMaterialPage(page, maxConsumption, signal);
      return { result: data, viewer };
    } catch (error) {
      const status = getMasonryMaterialErrorStatus(error);
      if (!MASONRY_MATERIAL_TAURI_MODE && !isAuthenticated && isMasonryMaterialServiceUnavailable(status)) {
        return { result: mockPage(), viewer: null };
      }
      return rejectWithValue(status);
    }
  },
);

export const getMasonryMaterialFeedItem = createMasonryMaterialThunk(
  'masonryMaterial/getFeed',
  async (
    { id, next, selectedId }: { id?: number; next: boolean; selectedId?: number },
    { getState, rejectWithValue, signal },
  ) => {
    const mockItem = () => {
      const material = getMasonryMaterialMockFeedItem(id, next);
      return selectedId !== undefined && material?.id === selectedId
        ? getMasonryMaterialMockFeedItem(selectedId, true)
        : material;
    };
    if (MASONRY_MATERIAL_PAGES_MODE) return mockItem();

    try {
      if (next) await prepareMasonryMaterialFeed();
      const request = (currentId: number | undefined, advance: boolean) =>
        MASONRY_MATERIAL_TAURI_MODE
          ? requestTauriMasonryMaterialFeedItem(currentId, advance, signal)
          : api.masonryMaterials.getFeed({ id: currentId, next: advance || undefined }, { signal }).then(({ data }) => data);
      const material = await request(id, next);
      if (selectedId !== undefined && material.id === selectedId) {
        return request(selectedId, true);
      }
      return material;
    } catch (error) {
      const status = getMasonryMaterialErrorStatus(error);
      if (!MASONRY_MATERIAL_TAURI_MODE && !getState().masonryMaterialUser.isAuthenticated && isMasonryMaterialServiceUnavailable(status)) {
        return mockItem();
      }
      return rejectWithValue(status);
    }
  },
);

export const getMasonryMaterialDraft = createMasonryMaterialThunk(
  'masonryMaterial/getDraft',
  async (_: void, { rejectWithValue }) => {
    try {
      const response = await api.masonryMaterials.getDraft();
      return response.data;
    } catch (error) {
      const status = getMasonryMaterialErrorStatus(error);
      if (status === 404) {
        return null; // черновика нет — шаг 1
      }
      return rejectWithValue(status);
    }
  },
);

export const createMasonryMaterialDraft = createMasonryMaterialThunk(
  'masonryMaterial/create',
  async (
    data: { name: string; image: File; video: File },
    { rejectWithValue },
  ) => {
    try {
      const response = await api.masonryMaterials.create(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(getMasonryMaterialErrorStatus(error));
    }
  },
);

export const publishMasonryMaterial = createMasonryMaterialThunk(
  'masonryMaterial/publish',
  async (
    {
      id,
      ...data
    }: { id: number; shortDescription: string; shortDescriptionEn: string; mortarPerM3: number; consumptionPerM3: number },
    { rejectWithValue },
  ) => {
    try {
      const response = await api.masonryMaterials.publish(id, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(getMasonryMaterialErrorStatus(error));
    }
  },
);

export const deleteMasonryMaterial = createMasonryMaterialThunk(
  'masonryMaterial/remove',
  async (id: number, { rejectWithValue }) => {
    try {
      await api.masonryMaterials.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(getMasonryMaterialErrorStatus(error));
    }
  },
);

export const setMasonryMaterialLike = createMasonryMaterialThunk(
  'masonryMaterial/setLike',
  async ({ id, value }: { id: number; value: 0 | 1 }, { rejectWithValue }) => {
    try {
      const response = await api.masonryMaterials.setLike(id, { value });
      return response.data;
    } catch (error) {
      return rejectWithValue(getMasonryMaterialErrorStatus(error));
    }
  },
);

const masonryMaterialThunks = [
  getMasonryMaterialDraft,
  createMasonryMaterialDraft,
  publishMasonryMaterial,
  deleteMasonryMaterial,
  setMasonryMaterialLike,
] as const;

const masonryMaterialSlice = createSlice({
  name: 'masonryMaterial',
  initialState,
  reducers: {
    setMasonryMaterialMaxConsumption(state, action: PayloadAction<number>) {
      state.maxConsumption = action.payload;
    },
    applyMasonryMaterialFilter(state) {
      state.appliedMaxConsumption = state.maxConsumption;
      state.page = 1;
    },
    setMasonryMaterialPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
    resetMasonryMaterialFilter(state) {
      state.maxConsumption = MASONRY_MATERIAL_MAX_CONSUMPTION;
      state.appliedMaxConsumption = MASONRY_MATERIAL_MAX_CONSUMPTION;
      state.page = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getMasonryMaterialList.pending, (state, action) => {
        state.listRequestId = action.meta.requestId;
        state.listError = false;
      })
      .addCase(getMasonryMaterialList.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;

        state.listRequestId = null;
        const { result, viewer } = action.payload;
        state.total = result.total;
        state.materials = result.data;
        state.listViewer = viewer;
        const lastPage = Math.max(1, Math.ceil(state.total / result.limit));
        state.page = Math.min(state.page, lastPage);
      })
      .addCase(getMasonryMaterialList.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;

        state.listRequestId = null;
        state.listError = !action.meta.aborted;
      })
      .addCase(getMasonryMaterialFeedItem.pending, (state, action) => {
        state.feedRequestId = action.meta.requestId;
      })
      .addCase(getMasonryMaterialFeedItem.fulfilled, (state, action) => {
        if (state.feedRequestId !== action.meta.requestId) return;

        state.feedRequestId = null;
        state.feedItem = action.payload;
      })
      .addCase(getMasonryMaterialFeedItem.rejected, (state, action) => {
        if (state.feedRequestId !== action.meta.requestId) return;

        state.feedRequestId = null;
        if (!action.meta.aborted && !action.meta.arg.next) {
          state.feedItem = null;
        }
      })
      .addCase(getMasonryMaterialDraft.fulfilled, (state, action) => {
        state.draft = action.payload;
      })
      .addCase(createMasonryMaterialDraft.fulfilled, (state, action) => {
        state.draft = action.payload;
      })
      .addCase(publishMasonryMaterial.fulfilled, (state) => {
        state.draft = null;
      })
      .addCase(deleteMasonryMaterial.fulfilled, (state, action) => {
        state.materials = state.materials.filter((material) => material.id !== action.payload);
      })
      .addCase(setMasonryMaterialLike.fulfilled, (state, action) => {
        const material = action.payload;
        if (state.feedItem?.id === material.id) {
          state.feedItem = material;
        }
        state.materials = state.materials.map((item) => (item.id === material.id ? material : item));
      })
      .addMatcher(isPending(...masonryMaterialThunks), (state) => {
        state.loading = true;
      })
      .addMatcher(isFulfilled(...masonryMaterialThunks), (state) => {
        state.loading = false;
      })
      .addMatcher(isRejected(...masonryMaterialThunks), (state) => {
        state.loading = false;
      });
  },
});

export const {
  setMasonryMaterialMaxConsumption,
  applyMasonryMaterialFilter,
  setMasonryMaterialPage,
  resetMasonryMaterialFilter,
} = masonryMaterialSlice.actions;
export default masonryMaterialSlice.reducer;
