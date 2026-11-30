import { createSlice, nanoid } from '@reduxjs/toolkit';

const notifySlice = createSlice({
  name: 'notify',
  initialState: { items: [] },
  reducers: {
    push: {
      reducer(state, { payload }) {
        state.items.push(payload);
      },
      prepare(type, text) {
        return { payload: { id: nanoid(), type, text } };
      },
    },
    dismiss(state, { payload }) {
      state.items = state.items.filter((n) => n.id !== payload);
    },
  },
});

export const { push: notify, dismiss } = notifySlice.actions;
export default notifySlice.reducer;
