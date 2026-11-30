const { Sequelize, Op } = require('sequelize');
const { Country, Route } = require('../models');
const crudFactory = require('./crudFactory');

const num = (v) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);

module.exports = crudFactory(Country, {
  fields: ['name', 'visaCost', 'photoUrl', 'description'],
  searchFields: ['name', 'description'],
  attributes: {
    include: [
      [Sequelize.literal('(SELECT COUNT(*)::int FROM routes AS r WHERE r.country_id = "Country"."id")'), 'routesCount'],
    ],
  },
  sortMap: {
    id: ['id'],
    name: ['name'],
    visaCost: ['visaCost'],
    routesCount: [Sequelize.literal('"routesCount"')],
    createdAt: ['createdAt'],
  },
  defaultSort: 'name',
  // фильтры: visaMin, visaMax, hasRoutes=true|false (можно комбинировать)
  buildFilter: (q) => {
    const where = {};
    const min = num(q.visaMin);
    const max = num(q.visaMax);
    if (min !== undefined || max !== undefined) {
      where.visaCost = {};
      if (min !== undefined) where.visaCost[Op.gte] = min;
      if (max !== undefined) where.visaCost[Op.lte] = max;
    }
    if (q.hasRoutes === 'true') where.id = { [Op.in]: Sequelize.literal('(SELECT DISTINCT country_id FROM routes)') };
    if (q.hasRoutes === 'false') where.id = { [Op.notIn]: Sequelize.literal('(SELECT DISTINCT country_id FROM routes)') };
    return where;
  },
  deleteGuard: async (country) => {
    const n = await Route.count({ where: { countryId: country.id } });
    return n > 0
      ? `Невозможно удалить страну «${country.name}»: для неё организовано маршрутов — ${n}. Сначала удалите маршруты.`
      : null;
  },
});
