import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { resourceApi } from '../api/resources';
import { parseError } from '../api/http';
import { notify } from '../store/notifySlice';
import useFetch from '../utils/useFetch';
import ConfirmDialog from './ConfirmDialog';
import Photo from './Photo';
import { formatDate, formatMoney } from '../utils/format';

const Row = ({ label, children }) => (
  <div className="detail-row">
    <dt>{label}</dt>
    <dd>{children ?? '—'}</dd>
  </div>
);

function Related({ title, loading, items, render }) {
  return (
    <div className="card related">
      <h3>{title}</h3>
      {loading ? <p className="muted">Загрузка…</p> : items.length ? <ul>{items.map(render)}</ul> : <p className="muted">Нет записей</p>}
    </div>
  );
}

// связанные записи берутся напрямую с сервера
function useRelated(resource, params, id) {
  const { data, loading } = useFetch(() => resourceApi(resource).list({ limit: 100, ...params }), [resource, id], { notifyError: false });
  return { items: data?.data || [], loading };
}

function CountryInfo({ item }) {
  const rel = useRelated('routes', { countryId: item.id }, item.id);
  return (
    <>
      <dl className="details">
        <Row label="Код страны">{item.id}</Row>
        <Row label="Стоимость визы">{formatMoney(item.visaCost)}</Row>
        <Row label="Маршрутов">{item.routesCount}</Row>
        <Row label="Описание">{item.description}</Row>
      </dl>
      <Related
        title="Маршруты в страну"
        loading={rel.loading}
        items={rel.items}
        render={(r) => (
          <li key={r.id}>
            <Link to={`/routes/${r.id}`}>{r.name}</Link> <span className="muted">· {r.durationDays ?? '—'} дн.</span>
          </li>
        )}
      />
    </>
  );
}

function RouteInfo({ item }) {
  const rel = useRelated('sales', { routeId: item.id, sortBy: 'saleDate', order: 'desc' }, item.id);
  return (
    <>
      <dl className="details">
        <Row label="Код маршрута">{item.id}</Row>
        <Row label="Страна">{item.country && <Link to={`/countries/${item.country.id}`}>{item.country.name}</Link>}</Row>
        <Row label="Длительность">{item.durationDays ? `${item.durationDays} дн.` : null}</Row>
        <Row label="Продаж">{item.salesCount}</Row>
        <Row label="Описание">{item.description}</Row>
      </dl>
      <Related
        title="Продажи по маршруту"
        loading={rel.loading}
        items={rel.items}
        render={(s) => (
          <li key={s.id}>
            <Link to={`/sales/${s.id}`}>{formatDate(s.saleDate)}</Link>{' '}
            <span className="muted">· {s.purpose} · {s.ticketsCount} шт. · {formatMoney(s.total)}</span>
          </li>
        )}
      />
    </>
  );
}

function SaleInfo({ item }) {
  return (
    <dl className="details">
      <Row label="Номер продажи">{item.id}</Row>
      <Row label="Маршрут">{item.route && <Link to={`/routes/${item.route.id}`}>{item.route.name}</Link>}</Row>
      <Row label="Страна">{item.route?.country && <Link to={`/countries/${item.route.country.id}`}>{item.route.country.name}</Link>}</Row>
      <Row label="Цель путешествия">{item.purpose}</Row>
      <Row label="Цена путевки">{formatMoney(item.price)}</Row>
      <Row label="Продано путевок">{item.ticketsCount}</Row>
      <Row label="Сумма">{formatMoney(item.total)}</Row>
      <Row label="Дата продажи">{formatDate(item.saleDate)}</Row>
    </dl>
  );
}

const info = { countries: CountryInfo, routes: RouteInfo, sales: SaleInfo };

// Страница описания записи: фото, данные, связанные записи, изменение и удаление
export default function DetailsPage({ config }) {
  const { resource, basePath, itemTitle } = config;
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const api = useMemo(() => resourceApi(resource), [resource]);
  const { data, loading: currentLoading, error: currentError } = useFetch(() => api.get(id), [api, id], { notifyError: false });
  const current = data && String(data.id) === String(id) ? data : null;
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (currentLoading || (!current && !currentError)) return <div className="loader">Загрузка…</div>;
  if (currentError) {
    return (
      <div className="card empty-state">
        <h2>{currentError.status === 404 ? 'Запись не найдена' : 'Ошибка загрузки'}</h2>
        <p className="muted">{currentError.message}</p>
        <Link className="btn" to={basePath}>К списку</Link>
      </div>
    );
  }

  const Info = info[resource];
  const photo = current.photoUrl ?? current.route?.photoUrl;
  const heading = current.name || current.route?.name || `Продажа №${current.id}`;

  const doDelete = async () => {
    setBusy(true);
    try {
      await api.remove(current.id);
      dispatch(notify('success', 'Запись удалена'));
      navigate(basePath);
    } catch (e) {
      dispatch(notify('error', parseError(e).message));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>{heading}</h1>
        <div className="head-actions">
          <Link className="btn" to={basePath}>← К списку</Link>
          <Link className="btn btn-primary" to={`${basePath}/${current.id}/edit`}>Изменить</Link>
          <button className="btn btn-danger-outline" onClick={() => setConfirm(true)}>Удалить</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card detail-photo">
          <Photo src={photo} alt={heading} />
        </div>
        <div className="detail-info">
          <Info item={current} />
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        text={`Вы действительно хотите удалить ${itemTitle(current)}?`}
        busy={busy}
        onConfirm={doDelete}
        onCancel={() => setConfirm(false)}
      />
    </section>
  );
}
