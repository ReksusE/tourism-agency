// Валидаторы форм на клиенте: (value, allValues) => строка с ошибкой | null
const empty = (v) => v === undefined || v === null || String(v).trim() === '';

export const required = (msg = 'Обязательное поле') => (v) => (empty(v) ? msg : null);

export const compose = (...fns) => (v, all) => {
  for (const f of fns) {
    const m = f(v, all);
    if (m) return m;
  }
  return null;
};

export const length = (min, max) => (v) => {
  if (empty(v)) return null;
  const l = String(v).trim().length;
  if (l < min) return `Минимум ${min} симв.`;
  if (l > max) return `Максимум ${max} симв.`;
  return null;
};

export const numberRange = (min, max, { int = false } = {}) => (v) => {
  if (empty(v)) return null;
  const n = Number(String(v).replace(',', '.'));
  if (Number.isNaN(n)) return 'Введите число';
  if (int && !Number.isInteger(n)) return 'Нужно целое число';
  if (n < min) return `Не меньше ${min}`;
  if (n > max) return `Не больше ${max}`;
  return null;
};

export const url = (v) => {
  if (empty(v)) return null;
  try {
    const u = new URL(v);
    return ['http:', 'https:'].includes(u.protocol) ? null : 'Допустимы только http/https ссылки';
  } catch {
    return 'Некорректная ссылка';
  }
};

export const hasLetters = (v) => (empty(v) || /\p{L}/u.test(v) ? null : 'Должно содержать буквы');
export const noDigits = (v) => (empty(v) || !/\d/.test(v) ? null : 'Цифры недопустимы');

export const notFuture = (v) => {
  if (empty(v)) return null;
  const today = new Date().toISOString().slice(0, 10);
  return v > today ? 'Дата не может быть в будущем' : null;
};

export const todayISO = () => new Date().toISOString().slice(0, 10);
