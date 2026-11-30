const { Router } = require('express');
const country = require('../controllers/countryController');
const route = require('../controllers/routeController');
const sale = require('../controllers/saleController');
const report = require('../controllers/reportController');
const { PURPOSES } = require('../models');

function crudRouter(c) {
  const r = Router();
  r.get('/', c.list);
  r.post('/', c.create);
  r.get('/:id/exists', c.exists);
  r.head('/:id', c.exists);
  r.get('/:id', c.getOne);
  r.put('/:id', c.update);
  r.patch('/:id', c.update);
  r.delete('/:id', c.remove);
  return r;
}

const api = Router();
api.get('/health', (req, res) => res.json({ status: 'ok' }));
api.get('/purposes', (req, res) => res.json(PURPOSES));
api.get('/reports/sales', report.salesReport);
api.get('/reports/popular', report.popularRoutes);
api.use('/countries', crudRouter(country));
api.use('/routes', crudRouter(route));
api.use('/sales', crudRouter(sale));

module.exports = api;
