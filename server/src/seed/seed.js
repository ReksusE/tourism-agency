// Заполнение БД тестовыми данными из seed.json. Запуск: npm run seed
// Внимание: таблицы пересоздаются (sync force), прежние данные удаляются.
const path = require('path');
const fs = require('fs');
const { sequelize, Country, Route, Sale } = require('../models');

async function seed() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
  await sequelize.authenticate();
  await sequelize.sync({ force: true });

  await Country.bulkCreate(data.countries, { validate: true });
  await Route.bulkCreate(data.routes, { validate: true });
  await Sale.bulkCreate(data.sales, { validate: true });

  // синхронизируем последовательности id после вставки с явными id
  for (const table of ['countries', 'routes', 'sales']) {
    await sequelize.query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT MAX(id) FROM ${table}))`);
  }

  console.log(
    `Готово: стран — ${data.countries.length}, маршрутов — ${data.routes.length}, продаж — ${data.sales.length}, ` +
      `всего записей — ${data.countries.length + data.routes.length + data.sales.length}`
  );
}

seed()
  .catch((e) => {
    console.error('Ошибка сидирования:', e.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
