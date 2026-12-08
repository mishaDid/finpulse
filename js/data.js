export const INCOME_CATEGORIES = [
  { id: 'salary',   emoji: '💼', label: 'Зарплата' },
  { id: 'payout',   emoji: '🎁', label: 'Выплата' },
  { id: 'atm',      emoji: '🏧', label: 'Банкомат' },
  { id: 'transfer', emoji: '💸', label: 'Пересылка' },
  { id: 'other',    emoji: '✨', label: 'Другое' }
];

export const EXPENSE_CATEGORIES = [
  { id: 'shop',     emoji: '🛒', label: 'Магазин' },
  { id: 'transfer', emoji: '💸', label: 'Пересылка' },
  { id: 'cash',     emoji: '🏧', label: 'Снятие с карты' },
  { id: 'internet', emoji: '🌐', label: 'Интернет-оплата' },
  { id: 'other',    emoji: '✨', label: 'Другое' }
];

export const GOAL_EMOJIS = ['🎯', '🏠', '🚗', '✈️', '💻', '🎓', '💍', '🎁', '🏖️', '📱'];

export const CARD_STYLES = [
  { id: 'aurora', label: 'Аврора' },
  { id: 'ocean',  label: 'Океан' },
  { id: 'sunset', label: 'Закат' },
  { id: 'carbon', label: 'Карбон' },
  { id: 'gold',   label: 'Золото' }
];

export const CATEGORY_COLORS = {
  shop: '#7c5cff',
  transfer: '#00d4ff',
  cash: '#ff9f43',
  internet: '#2ee6a8',
  other: '#8b93ad',
  salary: '#2ee6a8',
  payout: '#00d4ff',
  atm: '#ff9f43'
};

export function findCategory(id, type) {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.find(c => c.id === id) || { emoji: '✨', label: 'Другое', id: 'other' };
}
