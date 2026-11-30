// Генерирует postman/tourism-agency.postman_collection.json с тестами (pm.test)
// Запуск: node scripts/generate-postman.js
const fs = require('fs');
const path = require('path');

const j = { 'Content-Type': 'application/json' };
const req = (name, method, url, body, tests) => ({
  name,
  event: [{ listen: 'test', script: { type: 'text/javascript', exec: tests } }],
  request: {
    method,
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    body: body ? { mode: 'raw', raw: JSON.stringify(body, null, 2) } : undefined,
    url: { raw: `{{baseUrl}}${url}`, host: ['{{baseUrl}}'], path: url.split('?')[0].split('/').filter(Boolean), query: (url.split('?')[1] || '').split('&').filter(Boolean).map((p) => { const [key, value] = p.split('='); return { key, value: decodeURIComponent(value || '') }; }) },
  },
});
const status = (code) => `pm.test('Статус ${code}', () => pm.response.to.have.status(${code}));`;

const folder = (name, item) => ({ name, item });

const collection = {
  info: { name: 'Турагентство (ЛР №7, вариант 6)', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [{ key: 'baseUrl', value: 'http://localhost:5000/api' }],
  item: [
    folder('1. Страны', [
      req('Создать страну (валидный запрос)', 'POST', '/countries', { name: 'Япония', visaCost: 4000, photoUrl: 'https://picsum.photos/seed/japan/900/600', description: 'Токио, Киото, Фудзи' }, [
        status(201), "const b = pm.response.json();", "pm.collectionVariables.set('countryId', b.id);", "pm.test('Вернулась созданная запись', () => pm.expect(b.name).to.eql('Япония'));",
      ]),
      req('Создать страну (ошибки валидации)', 'POST', '/countries', { name: 'X1', visaCost: -5, photoUrl: 'abc' }, [
        status(400), "pm.test('3 ошибки по полям', () => pm.expect(pm.response.json().errors.length).to.eql(3));",
      ]),
      req('Создать страну (дубликат)', 'POST', '/countries', { name: 'Япония', visaCost: 1 }, [status(409)]),
      req('Список с пагинацией и сортировкой', 'GET', '/countries?page=1&limit=5&sortBy=routesCount&order=desc', null, [
        status(200), "const b = pm.response.json();", "pm.test('Не более 5 записей', () => pm.expect(b.data.length).to.be.at.most(5));", "pm.test('Есть meta', () => pm.expect(b.meta).to.include.keys('total','page','limit','pages'));",
      ]),
      req('Фильтр по нескольким полям (виза + есть маршруты)', 'GET', '/countries?visaMin=2000&visaMax=8000&hasRoutes=true&sortBy=visaCost', null, [
        status(200), "pm.test('Все визы в диапазоне', () => pm.response.json().data.forEach(c => pm.expect(Number(c.visaCost)).to.be.within(2000, 8000)));",
      ]),
      req('Поиск по названию/описанию', 'GET', '/countries?q=Рим', null, [status(200)]),
      req('Получить по id', 'GET', '/countries/{{countryId}}', null, [status(200)]),
      req('Проверка существования (GET)', 'GET', '/countries/{{countryId}}/exists', null, [status(200), "pm.test('exists=true', () => pm.expect(pm.response.json().exists).to.be.true);"]),
      req('Проверка существования (HEAD)', 'HEAD', '/countries/{{countryId}}', null, [status(200)]),
      req('Несуществующая запись → 404', 'GET', '/countries/999999', null, [status(404)]),
      req('Обновить страну', 'PUT', '/countries/{{countryId}}', { name: 'Япония', visaCost: 4500 }, [status(200), "pm.test('Виза обновлена', () => pm.expect(Number(pm.response.json().visaCost)).to.eql(4500));"]),
      req('Недопустимое поле сортировки → 400', 'GET', '/countries?sortBy=zzz', null, [status(400)]),
    ]),
    folder('2. Маршруты', [
      req('Создать маршрут', 'POST', '/routes', { countryId: '{{countryId}}', name: 'Токио — Киото', durationDays: 10, description: 'Классический тур' }, [
        status(201), "pm.collectionVariables.set('routeId', pm.response.json().id);",
      ]),
      req('Создать маршрут (несуществующая страна)', 'POST', '/routes', { countryId: 999999, name: 'Тест маршрут' }, [status(400)]),
      req('Создать маршрут (ошибки валидации)', 'POST', '/routes', { countryId: 1, name: '12', durationDays: 0 }, [status(400)]),
      req('Список: фильтр по стране и длительности + поиск', 'GET', '/routes?countryId=4&durationMin=8&q=Бангкок&sortBy=country', null, [status(200)]),
      req('Список: маршруты без продаж', 'GET', '/routes?hasSales=false&limit=50', null, [status(200)]),
      req('Получить маршрут по id', 'GET', '/routes/{{routeId}}', null, [status(200), "pm.test('Есть страна', () => pm.expect(pm.response.json().country.name).to.eql('Япония'));"]),
      req('Обновить маршрут', 'PUT', '/routes/{{routeId}}', { countryId: '{{countryId}}', name: 'Токио — Киото — Осака', durationDays: 12 }, [status(200)]),
    ]),
    folder('3. Продажи', [
      req('Создать продажу', 'POST', '/sales', { routeId: '{{routeId}}', purpose: 'отдых', price: 150000, ticketsCount: 2, saleDate: '2026-11-01' }, [
        status(201), "const b = pm.response.json();", "pm.collectionVariables.set('saleId', b.id);", "pm.test('Сумма = цена × количество', () => pm.expect(b.total).to.eql(300000));",
      ]),
      req('Создать продажу (ошибки валидации)', 'POST', '/sales', { routeId: 1, purpose: 'x', price: 0, ticketsCount: 1.5, saleDate: '2099-01-01' }, [status(400), "pm.test('4 ошибки', () => pm.expect(pm.response.json().errors.length).to.eql(4));"]),
      req('Список: несколько фильтров + поиск + сортировка', 'GET', '/sales?year=2026&purpose=отдых,лечение&priceMin=50000&sortBy=total&order=desc&q=Турц&limit=5', null, [status(200)]),
      req('Список: по стране и датам', 'GET', '/sales?countryId=1&dateFrom=2026-01-01&dateTo=2026-06-30', null, [status(200)]),
      req('Получить продажу', 'GET', '/sales/{{saleId}}', null, [status(200)]),
      req('Обновить продажу (PATCH)', 'PATCH', '/sales/{{saleId}}', { ticketsCount: 3 }, [status(200), "pm.test('Количество изменилось', () => pm.expect(pm.response.json().ticketsCount).to.eql(3));"]),
    ]),
    folder('4. Удаление и ограничения целостности', [
      req('Удалить страну с маршрутами → 409', 'DELETE', '/countries/{{countryId}}', null, [status(409), "pm.test('Есть пояснение', () => pm.expect(pm.response.json().message).to.include('маршрут'));"]),
      req('Удалить маршрут с продажами → 409', 'DELETE', '/routes/{{routeId}}', null, [status(409)]),
      req('Удалить продажу', 'DELETE', '/sales/{{saleId}}', null, [status(200)]),
      req('Удалить маршрут', 'DELETE', '/routes/{{routeId}}', null, [status(200)]),
      req('Удалить страну', 'DELETE', '/countries/{{countryId}}', null, [status(200)]),
      req('Повторное удаление → 404', 'DELETE', '/countries/{{countryId}}', null, [status(404)]),
    ]),
    folder('5. Отчёты', [
      req('Популярные маршруты за год', 'GET', '/reports/popular?year=2026&limit=5', null, [status(200), "pm.test('Отсортировано по убыванию', () => { const d = pm.response.json().data; for (let i=1;i<d.length;i++) pm.expect(d[i-1].tickets).to.be.at.least(d[i].tickets); });"]),
      req('Ведомость реализации путёвок', 'GET', '/reports/sales', null, [status(200), "pm.test('Есть итог по турагентству', () => pm.expect(pm.response.json().total).to.have.keys('tickets','revenue'));"]),
    ]),
  ],
};

const out = path.join(__dirname, '..', 'postman', 'tourism-agency.postman_collection.json');
fs.writeFileSync(out, JSON.stringify(collection, null, 2));
console.log('postman collection written');
