const { Sequelize, Op } = require('sequelize');
const { Route, Country, Sale } = require('../models');
const crudFactory = require('./crudFactory');

const num = (v) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);

module.exports = crudFactory(Route, {
  fields: ['countryId', 'name', 'durationDays', 'photoUrl', 'description'],
  include: [{ model: Country, as: 'country', attributes: ['id', 'name', 'visaCost', 'photoUrl'] }],
  attributes: {
    include: [
      [Sequelize.literal('(SELECT COUNT(*)::int FROM sales AS s WHERE s.route_id = "Route"."id")'), 'salesCount'],
    ],
  },
  searchFields: ['name', 'description', '$country.name$'],
  sortMap: {
    id: ['id'],
    name: ['name'],
    durationDays: ['durationDays'],
    country: [{ model: Country, as: 'country' }, 'name'],
    salesCount: [Sequelize.literal('"salesCount"')],
  },
  defaultSort: 'name',
  buildFilter: (q) => {
    const where = {};
    if (num(q.countryId) !== undefined) where.countryId = num(q.countryId);
    const min = num(q.durationMin);
    const max = num(q.durationMax);
    if (min !== undefined || max !== undefined) {
      where.durationDays = {};
      if (min !== undefined) where.durationDays[Op.gte] = min;
      if (max !== undefined) where.durationDays[Op.lte] = max;
    }
    if (q.hasSales === 'true') where.id = { [Op.in]: Sequelize.literal('(SELECT DISTINCT route_id FROM sales)') };
    if (q.hasSales === 'false') where.id = { [Op.notIn]: Sequelize.literal('(SELECT DISTINCT route_id FROM sales)') };
    return where;
  },
  deleteGuard: async (route) => {
    const n = await Sale.count({ where: { routeId: route.id } });
    return n > 0
      ? `Невозможно удалить маршрут «${route.name}»: по нему оформлено продаж — ${n}.`
      : null;
  },
});
