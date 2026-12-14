import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type TextEmbeddings = Partial<Record<string, number[]>>;

const masonryMaterialEmbeddingsSlice = createSlice({
  name: 'masonryMaterialEmbeddings',
  initialState: {} as TextEmbeddings,
  reducers: {
    cacheTextEmbeddings(state, action: PayloadAction<{ description: string; vector: number[] }[]>) {
      for (const { description, vector } of action.payload) {
        state[description] = vector;
      }
    },
  },
});

export const { cacheTextEmbeddings } = masonryMaterialEmbeddingsSlice.actions;
export default masonryMaterialEmbeddingsSlice.reducer;
