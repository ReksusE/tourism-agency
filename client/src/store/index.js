import { configureStore } from '@reduxjs/toolkit';
import notifyReducer from './notifySlice';
import lookupsReducer from './lookupsSlice';

// Redux хранит только то, что действительно общее для приложения:
//  - notify  — всплывающие уведомления (пишут любые компоненты, читает один Toasts);
//  - lookups — справочники для выпадающих списков (используются в фильтрах и формах разных страниц).
// Остальные данные (списки, карточки, отчёты) компоненты берут напрямую с сервера через Axios.
export const store = configureStore({
  reducer: {
    notify: notifyReducer,
    lookups: lookupsReducer,
  },
});
