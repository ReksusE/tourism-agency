const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');
const ApiError = require('../utils/ApiError');

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

// GET /api/reports/sales?dateFrom=&dateTo=
// Ведомость реализации путевок: группировка по странам, итоги по стране и по турагентству.
exports.salesReport = async (req, res, next) => {
  try {
    const { dateFrom, dateTo } = req.query;
    if ((dateFrom && !isDate(dateFrom)) || (dateTo && !isDate(dateTo))) {
      throw ApiError.badRequest('Даты задаются в формате ГГГГ-ММ-ДД');
    }
    const rows = await sequelize.query(
      `SELECT c.id AS "countryId", c.name AS "countryName",
              r.id AS "routeId", r.name AS "routeName",
              COALESCE(SUM(s.tickets_count), 0)::int AS tickets,
              COALESCE(SUM(s.price * s.tickets_count), 0)::float AS revenue
         FROM countries c
         JOIN routes r ON r.country_id = c.id
         LEFT JOIN sales s ON s.route_id = r.id
              AND (:dateFrom::date IS NULL OR s.sale_date >= :dateFrom::date)
              AND (:dateTo::date IS NULL OR s.sale_date <= :dateTo::date)
        GROUP BY c.id, c.name, r.id, r.name
        ORDER BY c.name, r.name`,
      { replacements: { dateFrom: dateFrom || null, dateTo: dateTo || null }, type: QueryTypes.SELECT }
    );

    const byCountry = new Map();
    for (const row of rows) {
      if (!byCountry.has(row.countryId)) {
        byCountry.set(row.countryId, { countryId: row.countryId, countryName: row.countryName, routes: [], tickets: 0, revenue: 0 });
      }
      const c = byCountry.get(row.countryId);
      c.routes.push({ routeId: row.routeId, routeName: row.routeName, tickets: row.tickets, revenue: row.revenue });
      c.tickets += row.tickets;
      c.revenue = Math.round((c.revenue + row.revenue) * 100) / 100;
    }
    const countries = [...byCountry.values()];
    const total = countries.reduce(
      (acc, c) => ({ tickets: acc.tickets + c.tickets, revenue: Math.round((acc.revenue + c.revenue) * 100) / 100 }),
      { tickets: 0, revenue: 0 }
    );
    res.json({ dateFrom: dateFrom || null, dateTo: dateTo || null, countries, total });
  } catch (e) {
    next(e);
  }
};

// GET /api/reports/popular?year=2026&limit=10 — самые популярные маршруты за год
exports.popularRoutes = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const data = await sequelize.query(
      `SELECT r.id AS "routeId", r.name AS "routeName", c.name AS "countryName",
              SUM(s.tickets_count)::int AS tickets, COUNT(s.id)::int AS "salesCount",
              SUM(s.price * s.tickets_count)::float AS revenue
         FROM sales s
         JOIN routes r ON r.id = s.route_id
         JOIN countries c ON c.id = r.country_id
        WHERE s.sale_date >= :from::date AND s.sale_date <= :to::date
        GROUP BY r.id, r.name, c.name
        ORDER BY tickets DESC, r.name
        LIMIT :limit`,
      { replacements: { from: `${year}-01-01`, to: `${year}-12-31`, limit }, type: QueryTypes.SELECT }
    );
    res.json({ year, data });
  } catch (e) {
    next(e);
  }
};
