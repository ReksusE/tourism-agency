const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const formatMoney = (v) => (v === null || v === undefined || v === '' ? '—' : money.format(Number(v)));

export const formatDate = (d) => {
  if (!d) return '—';
  const date = new Date(`${d}T00:00:00`);
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('ru-RU');
};

export const PURPOSES = ['отдых', 'экскурсия', 'лечение', 'шоп-тур', 'обучение', 'другое'];
