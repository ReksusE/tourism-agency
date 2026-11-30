import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { resourceApi } from '../api/resources';
import { parseError } from '../api/http';
import { notify } from '../store/notifySlice';
import useFetch from '../utils/useFetch';
import ConfirmDialog from './ConfirmDialog';
import Pagination from './Pagination';
import SourceSelect from './SourceSelect';


export default function ListPage({ config }) {
  const { resource, basePath, title, newLabel, searchPlaceholder, defaultSort, columns, filters, itemTitle } = config;
  const dispatch = useDispatch();
  const api = useMemo(() => resourceApi(resource), [resource]);
  const [sp, setSp] = useSearchParams();
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filterNames = useMemo(() => ['q', ...filters.map((f) => f.name)], [filters]);
  const query = useMemo(() => {
    const p = Object.fromEntries(sp.entries());
    return {
      ...p,
      page: Number(p.page) || 1,
      limit: Number(p.limit) || 10,
      sortBy: p.sortBy || defaultSort.sortBy,
      order: p.order || defaultSort.order,
    };
  }, [sp, defaultSort]);

  const [draft, setDraft] = useState({});
  useEffect(() => {
    setDraft(Object.fromEntries(filterNames.map((n) => [n, sp.get(n) || ''])));
  }, [sp, filterNames]);

  const { data, loading, reload } = useFetch(() => api.list(query), [api, sp.toString()]);
  const items = data?.data || [];
  const meta = data?.meta || null;

  const update = (patch) => {
    const next = { ...query, ...patch };
    const clean = {};
    Object.entries(next).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) clean[k] = String(v);
    });
    setSp(clean);
  };

  const applyFilters = (e) => {
    e.preventDefault();
    update({ ...draft, page: 1 });
  };
  const resetFilters = () => {
    const cleared = Object.fromEntries(filterNames.map((n) => [n, '']));
    setSp({ sortBy: query.sortBy, order: query.order, limit: String(query.limit) });
    setDraft(cleared);
  };
  const toggleSort = (key) =>
    update({ sortBy: key, order: query.sortBy === key && query.order === 'asc' ? 'desc' : 'asc', page: 1 });

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.remove(toDelete.id);
      dispatch(notify('success', 'Запись удалена'));
      if (items.length === 1 && query.page > 1) update({ page: query.page - 1 });
      else reload();
    } catch (e) {
      // например, страну с маршрутами удалить нельзя — показываем причину
      dispatch(notify('error', parseError(e).message));
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const hasFilters = filterNames.some((n) => sp.get(n));

  return (
    <section>
      <div className="page-head">
        <h1>{title}</h1>
        <Link className="btn btn-primary" to={`${basePath}/new`}>＋ {newLabel}</Link>
      </div>

      <form className="filters card" onSubmit={applyFilters}>
        <div className="filter search">
          <label>Поиск</label>
          <input
            type="search"
            placeholder={searchPlaceholder}
            value={draft.q || ''}
            onChange={(e) => setDraft({ ...draft, q: e.target.value })}
          />
        </div>
        {filters.map((f) => (
          <div className="filter" key={f.name}>
            <label>{f.label}</label>
            {f.type === 'select' ? (
              <SourceSelect
                options={f.options}
                source={f.source}
                labelOf={f.labelOf}
                value={draft[f.name] || ''}
                onChange={(e) => setDraft({ ...draft, [f.name]: e.target.value })}
              />
            ) : (
              <input
                type={f.type}
                min={f.type === 'number' ? 0 : undefined}
                value={draft[f.name] || ''}
                onChange={(e) => setDraft({ ...draft, [f.name]: e.target.value })}
              />
            )}
          </div>
        ))}
        <div className="filter-actions">
          <button className="btn btn-primary" type="submit">Применить</button>
          <button className="btn" type="button" onClick={resetFilters} disabled={!hasFilters}>Сбросить</button>
        </div>
      </form>

      <div className={`card table-wrap ${loading ? 'is-loading' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.sortKey ? 'sortable' : ''} onClick={c.sortKey ? () => toggleSort(c.sortKey) : undefined}>
                  {c.label}
                  {c.sortKey && query.sortBy === c.sortKey && <span className="sort-ind">{query.order === 'asc' ? ' ▲' : ' ▼'}</span>}
                </th>
              ))}
              <th className="actions-col">Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id}>
                {columns.map((c) => (
                  <td key={c.key} data-label={c.label}>{c.render(row)}</td>
                ))}
                <td className="actions-cell" data-label="">
                  <div className="actions">
                  <Link className="btn btn-sm" to={`${basePath}/${row.id}`}>Открыть</Link>
                  <Link className="btn btn-sm" to={`${basePath}/${row.id}/edit`}>Изменить</Link>
                  <button className="btn btn-sm btn-danger-outline" onClick={() => setToDelete(row)}>Удалить</button>
                  </div>
                </td>
              </tr>
            ))}
            {!items.length && !loading && (
              <tr className="empty-row">
                <td colSpan={columns.length + 1}>Ничего не найдено</td>
              </tr>
            )}
          </tbody>
        </table>
        {loading && !items.length && <div className="loader">Загрузка…</div>}
      </div>

      <Pagination meta={meta} onPage={(page) => update({ page })} onLimit={(limit) => update({ limit, page: 1 })} />

      <ConfirmDialog
        open={!!toDelete}
        text={toDelete ? `Вы действительно хотите удалить ${itemTitle(toDelete)}?` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
