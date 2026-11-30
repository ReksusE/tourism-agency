import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { resourceApi } from '../api/resources';
import { parseError } from '../api/http';
import { notify } from './notifySlice';


export function createEntitySlice(resource) {
  const api = resourceApi(resource);

  const fetchList = createAsyncThunk(`${resource}/fetchList`, async (params, { rejectWithValue, dispatch }) => {
    try {
      return (await api.list(params)).data;
    } catch (e) {
      const err = parseError(e);
      dispatch(notify('error', err.message));
      return rejectWithValue(err);
    }
  });

  const fetchOne = createAsyncThunk(`${resource}/fetchOne`, async (id, { rejectWithValue }) => {
    try {
      return (await api.get(id)).data;
    } catch (e) {
      return rejectWithValue(parseError(e));
    }
  });

  const create = createAsyncThunk(`${resource}/create`, async (body, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await api.create(body);
      dispatch(notify('success', 'Запись добавлена'));
      return data;
    } catch (e) {
      const err = parseError(e);
      if (!err.errors.length) dispatch(notify('error', err.message));
      return rejectWithValue(err);
    }
  });

  const update = createAsyncThunk(`${resource}/update`, async ({ id, body }, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await api.update(id, body);
      dispatch(notify('success', 'Изменения сохранены'));
      return data;
    } catch (e) {
      const err = parseError(e);
      if (!err.errors.length) dispatch(notify('error', err.message));
      return rejectWithValue(err);
    }
  });

  // При невозможности удаления (409) показываем уведомление с причиной
  const remove = createAsyncThunk(`${resource}/remove`, async (id, { rejectWithValue, dispatch }) => {
    try {
      await api.remove(id);
      dispatch(notify('success', 'Запись удалена'));
      return id;
    } catch (e) {
      const err = parseError(e);
      dispatch(notify('error', err.message));
      return rejectWithValue(err);
    }
  });

  const slice = createSlice({
    name: resource,
    initialState: {
      items: [],
      meta: null,
      loading: false,
      current: null,
      currentLoading: false,
      currentError: null,
      saving: false,
    },
    reducers: {
      clearCurrent(state) {
        state.current = null;
        state.currentError = null;
      },
    },
    extraReducers: (b) => {
      b.addCase(fetchList.pending, (s) => { s.loading = true; })
        .addCase(fetchList.fulfilled, (s, { payload }) => { s.loading = false; s.items = payload.data; s.meta = payload.meta; })
        .addCase(fetchList.rejected, (s) => { s.loading = false; })
        .addCase(fetchOne.pending, (s) => { s.currentLoading = true; s.currentError = null; s.current = null; })
        .addCase(fetchOne.fulfilled, (s, { payload }) => { s.currentLoading = false; s.current = payload; })
        .addCase(fetchOne.rejected, (s, { payload }) => { s.currentLoading = false; s.currentError = payload || { message: 'Ошибка' }; })
        .addCase(create.pending, (s) => { s.saving = true; })
        .addCase(create.fulfilled, (s) => { s.saving = false; })
        .addCase(create.rejected, (s) => { s.saving = false; })
        .addCase(update.pending, (s) => { s.saving = true; })
        .addCase(update.fulfilled, (s, { payload }) => { s.saving = false; s.current = payload; })
        .addCase(update.rejected, (s) => { s.saving = false; });
    },
  });

  return { reducer: slice.reducer, actions: slice.actions, thunks: { fetchList, fetchOne, create, update, remove } };
}
