import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { resourceApi } from '../api/resources';
import { parseError } from '../api/http';
import { notify } from './notifySlice';

// Справочники (страны, маршруты) нужны сразу нескольким компонентам — фильтрам списков и формам —
// поэтому это один из немногих случаев, где данные хранятся в Redux.
export const fetchLookup = createAsyncThunk('lookups/fetch', async (resource, { rejectWithValue, dispatch }) => {
  try {
    const { data } = await resourceApi(resource).list({ limit: 100, sortBy: 'name' });
    return { resource, items: data.data };
  } catch (e) {
    const err = parseError(e);
    dispatch(notify('error', err.message));
    return rejectWithValue(err);
  }
});

const lookupsSlice = createSlice({
  name: 'lookups',
  initialState: { countries: [], routes: [] },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchLookup.fulfilled, (s, { payload }) => {
      s[payload.resource] = payload.items;
    });
  },
});

export default lookupsSlice.reducer;
