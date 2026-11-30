import { useEffect, useState } from 'react';
import http from '../api/http';

// Загружает список записей ресурса для выпадающих списков (до 100 записей)
export default function useOptions(resource) {
  const [options, setOptions] = useState([]);
  useEffect(() => {
    if (!resource) return undefined;
    let off = false;
    http
      .get(`/${resource}`, { params: { limit: 100, sortBy: 'name' } })
      .then(({ data }) => !off && setOptions(data.data))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [resource]);
  return options;
}

// Загружает связанные записи (например, маршруты страны) для страницы описания
export function useRelated(resource, params, deps) {
  const [state, setState] = useState({ items: [], loading: true });
  useEffect(() => {
    let off = false;
    setState({ items: [], loading: true });
    http
      .get(`/${resource}`, { params })
      .then(({ data }) => !off && setState({ items: data.data, loading: false }))
      .catch(() => !off && setState({ items: [], loading: false }));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
