const { Sequelize, Op } = require('sequelize');
const { Sale, Route, Country, PURPOSES } = require('../models');
const crudFactory = require('./crudFactory');

const num = (v) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);

const range = (min, max) => {
  if (min === undefined && max === undefined) return undefined;
  const r = {};
  if (min !== undefined) r[Op.gte] = min;
  if (max !== undefined) r[Op.lte] = max;
  return r;
};

module.exports = crudFactory(Sale, {
  fields: ['routeId', 'purpose', 'price', 'ticketsCount', 'saleDate'],
  include: [
    {
      model: Route,
      as: 'route',
      attributes: ['id', 'name', 'countryId', 'photoUrl'],
      include: [{ model: Country, as: 'country', attributes: ['id', 'name'] }],
    },
  ],
  searchFields: ['purpose', '$route.name$', '$route.country.name$'],
  sortMap: {
    id: ['id'],
    saleDate: ['saleDate'],
    price: ['price'],
    ticketsCount: ['ticketsCount'],
    purpose: ['purpose'],
    route: [{ model: Route, as: 'route' }, 'name'],
    total: [Sequelize.literal('"Sale"."price" * "Sale"."tickets_count"')],
  },
  defaultSort: 'saleDate',
  // фильтры: routeId, countryId, purpose (через запятую), priceMin/Max, ticketsMin/Max, dateFrom/dateTo, year
  buildFilter: (q) => {
    const where = {};
    if (num(q.routeId) !== undefined) where.routeId = num(q.routeId);
    if (num(q.countryId) !== undefined) where['$route.country_id$'] = num(q.countryId);
    if (q.purpose) {
      const list = String(q.purpose).split(',').map((s) => s.trim()).filter((s) => PURPOSES.includes(s));
      where.purpose = { [Op.in]: list.length ? list : ['__none__'] };
    }
    const price = range(num(q.priceMin), num(q.priceMax));
    if (price) where.price = price;
    const cnt = range(num(q.ticketsMin), num(q.ticketsMax));
    if (cnt) where.ticketsCount = cnt;

    let from = q.dateFrom;
    let to = q.dateTo;
    if (num(q.year) !== undefined) {
      from = from || `${num(q.year)}-01-01`;
      to = to || `${num(q.year)}-12-31`;
    }
    const dates = {};
    if (from) dates[Op.gte] = from;
    if (to) dates[Op.lte] = to;
    if (from || to) where.saleDate = dates;
    return where;
  },
});
