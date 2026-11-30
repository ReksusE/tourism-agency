require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const api = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json());

app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ message: 'Маршрут API не найден' }));
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    app.listen(PORT, () => console.log(`API запущен: http://localhost:${PORT}/api`));
  } catch (e) {
    console.error('Не удалось подключиться к БД:', e.message);
    process.exit(1);
  }
})();
