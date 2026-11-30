import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { parseError } from '../api/http';
import { notify } from '../store/notifySlice';

/**
 * Загрузка данных напрямую с сервера (Axios) в локальное состояние компонента.
 * fetcher: () => Promise<AxiosResponse>; deps — когда перезагружать.
 * Возвращает { data, loading, error, reload }.
 */
export default function useFetch(fetcher, deps, { enabled = true, notifyError = true } = {}) {
  const dispatch = useDispatch();
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    let off = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetcher()
      .then((res) => !off && setState({ data: res.data, loading: false, error: null }))
      .catch((e) => {
        if (off) return;
        const error = parseError(e);
        setState({ data: null, loading: false, error });
        if (notifyError) dispatch(notify('error', error.message));
      });
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled]);

  return { ...state, reload };
}
