import { useState } from 'react';
import { Link } from 'react-router-dom';
import { reportsApi } from '../api/resources';
import useFetch from '../utils/useFetch';
import { formatMoney } from '../utils/format';

export default function ReportsPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [range, setRange] = useState({ dateFrom: '', dateTo: '' });
  const [applied, setApplied] = useState({});

  // отчёты считаются на сервере SQL-запросами и берутся напрямую
  const { data: popular } = useFetch(() => reportsApi.popular({ year, limit: 10 }), [year]);
  const { data: sales, loading } = useFetch(() => reportsApi.sales(applied), [applied]);

  const loadReport = (e) => {
    e.preventDefault();
    const params = {};
    if (range.dateFrom) params.dateFrom = range.dateFrom;
    if (range.dateTo) params.dateTo = range.dateTo;
    setApplied(params);
  };

  return (
    <section>
      <div className="page-head">
        <h1>Отчёты</h1>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Самые популярные маршруты за год</h2>
          <input className="year-input" type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} />
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>#</th><th>Маршрут</th><th>Страна</th><th>Путёвок</th><th>Продаж</th><th>Выручка</th></tr>
            </thead>
            <tbody>
              {popular?.data.map((r, i) => (
                <tr key={r.routeId}>
                  <td data-label="#">{i + 1}</td>
                  <td data-label="Маршрут"><Link to={`/routes/${r.routeId}`}>{r.routeName}</Link></td>
                  <td data-label="Страна">{r.countryName}</td>
                  <td data-label="Путёвок">{r.tickets}</td>
                  <td data-label="Продаж">{r.salesCount}</td>
                  <td data-label="Выручка">{formatMoney(r.revenue)}</td>
                </tr>
              ))}
              {popular && !popular.data.length && <tr className="empty-row"><td colSpan={6}>Нет продаж за {year} год</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Ведомость реализации путевок</h2>
          <form className="inline-form" onSubmit={loadReport}>
            <label>с <input type="date" value={range.dateFrom} onChange={(e) => setRange({ ...range, dateFrom: e.target.value })} /></label>
            <label>по <input type="date" value={range.dateTo} onChange={(e) => setRange({ ...range, dateTo: e.target.value })} /></label>
            <button className="btn btn-primary btn-sm" type="submit">Сформировать</button>
          </form>
        </div>
        <div className={`table-wrap ${loading ? 'is-loading' : ''}`}>
          <table className="table report">
            <thead>
              <tr><th>Страна / маршрут</th><th>Путёвок продано</th><th>Выручка</th></tr>
            </thead>
            <tbody>
              {sales?.countries.map((c) => (
                <FragmentRows key={c.countryId} c={c} />
              ))}
              {sales && (
                <tr className="grand-total">
                  <td>ИТОГО по турагентству</td>
                  <td>{sales.total.tickets}</td>
                  <td>{formatMoney(sales.total.revenue)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function FragmentRows({ c }) {
  return (
    <>
      <tr className="group-head"><td colSpan={3}>{c.countryName}</td></tr>
      {c.routes.map((r) => (
        <tr key={r.routeId}>
          <td className="indent">{r.routeName}</td>
          <td>{r.tickets}</td>
          <td>{formatMoney(r.revenue)}</td>
        </tr>
      ))}
      <tr className="subtotal">
        <td>Итого по стране «{c.countryName}»</td>
        <td>{c.tickets}</td>
        <td>{formatMoney(c.revenue)}</td>
      </tr>
    </>
  );
}
