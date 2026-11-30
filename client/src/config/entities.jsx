import { Link } from 'react-router-dom';
import Photo from '../components/Photo';
import { formatDate, formatMoney, PURPOSES } from '../utils/format';
import { compose, hasLetters, length, noDigits, notFuture, numberRange, required, todayISO, url } from '../utils/validators';

const purposeOptions = PURPOSES.map((p) => ({ value: p, label: p }));
const yesNo = [
  { value: 'true', label: 'Да' },
  { value: 'false', label: 'Нет' },
];
const routeLabel = (r) => `${r.name}${r.country ? ` (${r.country.name})` : ''}`;

/* ---------------------------- СТРАНЫ ---------------------------- */
export const countriesCfg = {
  resource: 'countries',
  basePath: '/countries',
  title: 'Страны',
  newLabel: 'Добавить страну',
  searchPlaceholder: 'Поиск по названию и описанию…',
  defaultSort: { sortBy: 'name', order: 'asc' },
  itemTitle: (c) => `страну «${c.name}»`,
  columns: [
    { key: 'photo', label: '', render: (c) => <Photo className="thumb" src={c.photoUrl} alt={c.name} /> },
    { key: 'name', label: 'Страна', sortKey: 'name', render: (c) => <Link to={`/countries/${c.id}`}>{c.name}</Link> },
    { key: 'visaCost', label: 'Стоимость визы', sortKey: 'visaCost', render: (c) => formatMoney(c.visaCost) },
    { key: 'routesCount', label: 'Маршрутов', sortKey: 'routesCount', render: (c) => c.routesCount },
  ],
  filters: [
    { name: 'visaMin', label: 'Виза от, ₽', type: 'number' },
    { name: 'visaMax', label: 'Виза до, ₽', type: 'number' },
    { name: 'hasRoutes', label: 'Есть маршруты', type: 'select', options: yesNo },
  ],
  fields: [
    { name: 'name', label: 'Название страны', type: 'text', validate: compose(required(), length(2, 100), hasLetters, noDigits) },
    { name: 'visaCost', label: 'Стоимость визы, ₽', type: 'number', step: '0.01', default: '0', validate: compose(required(), numberRange(0, 1000000)) },
    { name: 'photoUrl', label: 'Фото (ссылка на изображение)', type: 'url', hint: 'https://…', validate: url, preview: true },
    { name: 'description', label: 'Описание', type: 'textarea' },
  ],
};

/* --------------------------- МАРШРУТЫ --------------------------- */
export const routesCfg = {
  resource: 'routes',
  basePath: '/routes',
  title: 'Маршруты',
  newLabel: 'Добавить маршрут',
  searchPlaceholder: 'Поиск по маршруту, стране, описанию…',
  defaultSort: { sortBy: 'name', order: 'asc' },
  itemTitle: (r) => `маршрут «${r.name}»`,
  columns: [
    { key: 'photo', label: '', render: (r) => <Photo className="thumb" src={r.photoUrl} alt={r.name} /> },
    { key: 'name', label: 'Маршрут', sortKey: 'name', render: (r) => <Link to={`/routes/${r.id}`}>{r.name}</Link> },
    { key: 'country', label: 'Страна', sortKey: 'country', render: (r) => (r.country ? <Link to={`/countries/${r.country.id}`}>{r.country.name}</Link> : '—') },
    { key: 'durationDays', label: 'Дней', sortKey: 'durationDays', render: (r) => r.durationDays ?? '—' },
    { key: 'salesCount', label: 'Продаж', sortKey: 'salesCount', render: (r) => r.salesCount },
  ],
  filters: [
    { name: 'countryId', label: 'Страна', type: 'select', source: 'countries' },
    { name: 'durationMin', label: 'Дней от', type: 'number' },
    { name: 'durationMax', label: 'Дней до', type: 'number' },
    { name: 'hasSales', label: 'Есть продажи', type: 'select', options: yesNo },
  ],
  fields: [
    { name: 'countryId', label: 'Страна', type: 'select', source: 'countries', numeric: true, validate: required('Выберите страну') },
    { name: 'name', label: 'Наименование маршрута', type: 'text', validate: compose(required(), length(3, 150), hasLetters) },
    { name: 'durationDays', label: 'Длительность, дней', type: 'number', step: '1', validate: numberRange(1, 365, { int: true }) },
    { name: 'photoUrl', label: 'Фото (ссылка на изображение)', type: 'url', hint: 'https://…', validate: url, preview: true },
    { name: 'description', label: 'Описание', type: 'textarea' },
  ],
};

/* ---------------------------- ПРОДАЖИ --------------------------- */
export const salesCfg = {
  resource: 'sales',
  basePath: '/sales',
  title: 'Продажи',
  newLabel: 'Добавить продажу',
  searchPlaceholder: 'Поиск по маршруту, стране, цели…',
  defaultSort: { sortBy: 'saleDate', order: 'desc' },
  itemTitle: (s) => `продажу №${s.id}`,
  columns: [
    { key: 'saleDate', label: 'Дата', sortKey: 'saleDate', render: (s) => formatDate(s.saleDate) },
    { key: 'route', label: 'Маршрут', sortKey: 'route', render: (s) => <Link to={`/sales/${s.id}`}>{s.route?.name}</Link> },
    { key: 'country', label: 'Страна', render: (s) => s.route?.country?.name || '—' },
    { key: 'purpose', label: 'Цель', sortKey: 'purpose', render: (s) => s.purpose },
    { key: 'price', label: 'Цена путевки', sortKey: 'price', render: (s) => formatMoney(s.price) },
    { key: 'ticketsCount', label: 'Кол-во', sortKey: 'ticketsCount', render: (s) => s.ticketsCount },
    { key: 'total', label: 'Сумма', sortKey: 'total', render: (s) => formatMoney(s.total) },
  ],
  filters: [
    { name: 'countryId', label: 'Страна', type: 'select', source: 'countries' },
    { name: 'routeId', label: 'Маршрут', type: 'select', source: 'routes', labelOf: routeLabel },
    { name: 'purpose', label: 'Цель', type: 'select', options: purposeOptions },
    { name: 'priceMin', label: 'Цена от, ₽', type: 'number' },
    { name: 'priceMax', label: 'Цена до, ₽', type: 'number' },
    { name: 'dateFrom', label: 'Дата с', type: 'date' },
    { name: 'dateTo', label: 'Дата по', type: 'date' },
  ],
  fields: [
    { name: 'routeId', label: 'Маршрут', type: 'select', source: 'routes', labelOf: routeLabel, numeric: true, validate: required('Выберите маршрут') },
    { name: 'purpose', label: 'Цель путешествия', type: 'select', options: purposeOptions, validate: required('Выберите цель') },
    { name: 'price', label: 'Цена путевки, ₽', type: 'number', step: '0.01', validate: compose(required(), numberRange(0.01, 100000000)) },
    { name: 'ticketsCount', label: 'Количество проданных путевок', type: 'number', step: '1', default: '1', validate: compose(required(), numberRange(1, 1000, { int: true })) },
    { name: 'saleDate', label: 'Дата продажи', type: 'date', max: todayISO(), default: todayISO(), validate: compose(required(), notFuture) },
  ],
};

export const entityConfigs = [countriesCfg, routesCfg, salesCfg];
