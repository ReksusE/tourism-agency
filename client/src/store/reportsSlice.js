import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { reportsApi } from '../api/resources';
import { parseError } from '../api/http';
import { notify } from './notifySlice';

export const fetchSalesReport = createAsyncThunk('reports/sales', async (params, { rejectWithValue, dispatch }) => {
  try {
    return (await reportsApi.sales(params)).data;
  } catch (e) {
    const err = parseError(e);
    dispatch(notify('error', err.message));
    return rejectWithValue(err);
  }
});

export const fetchPopular = createAsyncThunk('reports/popular', async (params, { rejectWithValue, dispatch }) => {
  try {
    return (await reportsApi.popular(params)).data;
  } catch (e) {
    const err = parseError(e);
    dispatch(notify('error', err.message));
    return rejectWithValue(err);
  }
});

const reportsSlice = createSlice({
  name: 'reports',
  initialState: { sales: null, popular: null, loading: false },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchSalesReport.pending, (s) => { s.loading = true; })
      .addCase(fetchSalesReport.fulfilled, (s, { payload }) => { s.loading = false; s.sales = payload; })
      .addCase(fetchSalesReport.rejected, (s) => { s.loading = false; })
      .addCase(fetchPopular.fulfilled, (s, { payload }) => { s.popular = payload; });
  },
});

export default reportsSlice.reducer;
