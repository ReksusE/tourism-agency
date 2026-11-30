const ApiError = require('../utils/ApiError');

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, errors: err.errors });
  }

  // Ошибки валидации моделей Sequelize (встроенные и пользовательские валидаторы)
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      message: 'Ошибка валидации данных',
      errors: err.errors.map((e) => ({ field: e.path, message: e.message })),
    });
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      message: 'Запись с такими значениями уже существует',
      errors: err.errors.map((e) => ({ field: e.path, message: e.message })),
    });
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    const text = (err.parent && err.parent.message) || '';
    if (text.startsWith('update or delete')) {
      return res.status(409).json({ message: 'Невозможно удалить: есть связанные записи' });
    }
    return res.status(400).json({
      message: 'Связанная запись не найдена',
      errors: [{ field: err.fields ? Object.keys(err.fields)[0] : undefined, message: 'Указана несуществующая запись' }],
    });
  }

  if (err.name === 'SequelizeDatabaseError') {
    return res.status(400).json({ message: 'Некорректные данные запроса' });
  }

  console.error(err);
  return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
};
