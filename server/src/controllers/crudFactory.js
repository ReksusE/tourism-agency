const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');

const pick = (obj, keys) =>
  keys.reduce((acc, k) => {
    if (obj && obj[k] !== undefined) acc[k] = obj[k] === '' ? null : obj[k];
    return acc;
  }, {});

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest('Некорректный идентификатор');
  return id;
}

/**
 * Универсальный CRUD-контроллер.
 * cfg:
 *  fields        — поля, которые разрешено записывать из body
 *  searchFields  — поля для полнотекстового поиска (?q=), допускаются '$route.name$'
 *  sortMap       — { ключ: [столбец | [модель, столбец]] } для ?sortBy=
 *  defaultSort   — ключ сортировки по умолчанию
 *  buildFilter   — (query) => where-условие для фильтров (несколько полей одновременно)
 *  include       — связанные модели
 *  attributes    — дополнительные атрибуты (вычисляемые)
 *  deleteGuard   — async (instance) => строка с причиной запрета удаления | null
 */
module.exports = function crudFactory(Model, cfg) {
  const {
    fields,
    searchFields = [],
    sortMap = { id: ['id'] },
    defaultSort = 'id',
    buildFilter = () => ({}),
    include = [],
    attributes,
    deleteGuard,
  } = cfg;

  const findOneOr404 = async (id) => {
    const item = await Model.findByPk(id, { include, attributes });
    if (!item) throw ApiError.notFound(`Запись с id=${id} не найдена`);
    return item;
  };

  return {
    // GET /?page=&limit=&sortBy=&order=&q=&<фильтры>
    list: async (req, res, next) => {
      try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

        const sortBy = req.query.sortBy || defaultSort;
        if (!sortMap[sortBy]) {
          throw ApiError.badRequest(`Сортировка по "${sortBy}" недоступна. Допустимо: ${Object.keys(sortMap).join(', ')}`);
        }
        const dir = String(req.query.order || 'asc').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

        const and = [buildFilter(req.query)];
        const q = (req.query.q || '').toString().trim();
        if (q && searchFields.length) {
          const pattern = `%${q.replace(/[%_\\]/g, '\\$&')}%`;
          and.push({ [Op.or]: searchFields.map((f) => ({ [f]: { [Op.iLike]: pattern } })) });
        }

        const order = [[...sortMap[sortBy], dir]];
        if (sortBy !== 'id') order.push(['id', 'ASC']);

        const { rows, count } = await Model.findAndCountAll({
          where: { [Op.and]: and },
          include,
          attributes,
          order,
          limit,
          offset: (page - 1) * limit,
          distinct: true,
        });

        res.json({
          data: rows,
          meta: { total: count, page, limit, pages: Math.max(1, Math.ceil(count / limit)), sortBy, order: dir.toLowerCase() },
        });
      } catch (e) {
        next(e);
      }
    },

    // GET /:id
    getOne: async (req, res, next) => {
      try {
        res.json(await findOneOr404(parseId(req.params.id)));
      } catch (e) {
        next(e);
      }
    },

    // GET /:id/exists  и  HEAD /:id
    exists: async (req, res, next) => {
      try {
        const id = parseId(req.params.id);
        const found = (await Model.count({ where: { id } })) > 0;
        if (req.method === 'HEAD') return res.sendStatus(found ? 200 : 404);
        return res.status(found ? 200 : 404).json({ exists: found });
      } catch (e) {
        next(e);
      }
    },

    // POST /
    create: async (req, res, next) => {
      try {
        const created = await Model.create(pick(req.body, fields));
        res.status(201).json(await findOneOr404(created.id));
      } catch (e) {
        next(e);
      }
    },

    // PUT/PATCH /:id
    update: async (req, res, next) => {
      try {
        const id = parseId(req.params.id);
        const item = await Model.findByPk(id);
        if (!item) throw ApiError.notFound(`Запись с id=${id} не найдена`);
        await item.update(pick(req.body, fields));
        res.json(await findOneOr404(id));
      } catch (e) {
        next(e);
      }
    },

    // DELETE /:id
    remove: async (req, res, next) => {
      try {
        const id = parseId(req.params.id);
        const item = await Model.findByPk(id);
        if (!item) throw ApiError.notFound(`Запись с id=${id} не найдена`);
        if (deleteGuard) {
          const reason = await deleteGuard(item);
          if (reason) throw ApiError.conflict(reason);
        }
        await item.destroy();
        res.json({ message: 'Запись удалена', id });
      } catch (e) {
        next(e);
      }
    },
  };
};

module.exports.parseId = parseId;
