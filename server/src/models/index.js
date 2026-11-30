const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const PURPOSES = ['отдых', 'экскурсия', 'лечение', 'шоп-тур', 'обучение', 'другое'];

const hasLetter = (v) => /\p{L}/u.test(v);

const Country = sequelize.define(
  'Country',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: { name: 'countries_name_unique', msg: 'Страна с таким названием уже существует' },
      validate: {
        notEmpty: { msg: 'Название страны обязательно' },
        len: { args: [2, 100], msg: 'Название страны: от 2 до 100 символов' },
        // пользовательский валидатор
        onlyLetters(value) {
          if (!hasLetter(value) || /\d/.test(value)) {
            throw new Error('Название страны должно содержать буквы и не содержать цифр');
          }
        },
      },
    },
    visaCost: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        isDecimal: { msg: 'Стоимость визы должна быть числом' },
        min: { args: [0], msg: 'Стоимость визы не может быть отрицательной' },
        max: { args: [1000000], msg: 'Стоимость визы слишком велика' },
      },
    },
    photoUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      validate: { isUrl: { msg: 'Фото должно быть корректной ссылкой (http/https)' } },
    },
    description: { type: DataTypes.TEXT, allowNull: true },
  },
  { tableName: 'countries' }
);

/* ---------------- МАРШРУТЫ ---------------- */
const Route = sequelize.define(
  'Route',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    countryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { isInt: { msg: 'Код страны должен быть целым числом' } },
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Наименование маршрута обязательно' },
        len: { args: [3, 150], msg: 'Наименование маршрута: от 3 до 150 символов' },
        hasLetters(value) {
          if (!hasLetter(value)) throw new Error('Наименование маршрута должно содержать буквы');
        },
      },
    },
    durationDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: { msg: 'Длительность должна быть целым числом дней' },
        min: { args: [1], msg: 'Длительность не менее 1 дня' },
        max: { args: [365], msg: 'Длительность не более 365 дней' },
      },
    },
    photoUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      validate: { isUrl: { msg: 'Фото должно быть корректной ссылкой (http/https)' } },
    },
    description: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: 'routes',
    indexes: [{ unique: true, fields: ['country_id', 'name'], name: 'routes_country_name_unique' }],
  }
);

/* ---------------- ПРОДАЖИ ---------------- */
const Sale = sequelize.define(
  'Sale',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    routeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { isInt: { msg: 'Код маршрута должен быть целым числом' } },
    },
    purpose: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Цель путешествия обязательна' },
        isIn: { args: [PURPOSES], msg: `Цель путешествия: ${PURPOSES.join(', ')}` },
      },
    },
    price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        isDecimal: { msg: 'Цена должна быть числом' },
        min: { args: [0.01], msg: 'Цена путевки должна быть больше 0' },
        max: { args: [100000000], msg: 'Цена путевки слишком велика' },
      },
    },
    ticketsCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: 'Количество путевок должно быть целым числом' },
        min: { args: [1], msg: 'Количество путевок не менее 1' },
        max: { args: [1000], msg: 'Количество путевок не более 1000' },
      },
    },
    saleDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: 'Некорректная дата продажи' },
        // пользовательский валидатор: дата не из будущего
        notInFuture(value) {
          const today = new Date().toISOString().slice(0, 10);
          if (value > today) throw new Error('Дата продажи не может быть в будущем');
        },
      },
    },
    // вычисляемое поле: сумма продажи
    total: {
      type: DataTypes.VIRTUAL,
      get() {
        return Math.round(Number(this.getDataValue('price')) * Number(this.getDataValue('ticketsCount')) * 100) / 100;
      },
    },
  },
  { tableName: 'sales' }
);

/* ---------------- СВЯЗИ ---------------- */
// Страна 1:M Маршруты (обязательная связь с обеих сторон на уровне БД: country_id NOT NULL)
Country.hasMany(Route, { foreignKey: { name: 'countryId', allowNull: false }, as: 'routes', onDelete: 'RESTRICT', onUpdate: 'CASCADE' });
Route.belongsTo(Country, { foreignKey: { name: 'countryId', allowNull: false }, as: 'country' });

// Маршрут 1:M Продажи (маршрут может не иметь продаж, продажа всегда имеет маршрут)
Route.hasMany(Sale, { foreignKey: { name: 'routeId', allowNull: false }, as: 'sales', onDelete: 'RESTRICT', onUpdate: 'CASCADE' });
Sale.belongsTo(Route, { foreignKey: { name: 'routeId', allowNull: false }, as: 'route' });

module.exports = { sequelize, Country, Route, Sale, PURPOSES };
