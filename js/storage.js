import { STORAGE_KEY } from './config.js';

const BACKUP_KEY = STORAGE_KEY + '.backup';

export function load() {
  // 1. Основной ключ
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object') return data;
    }
  } catch (e) {}

  // 2. Fallback — бэкап
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object') {
        try { localStorage.setItem(STORAGE_KEY, raw); } catch (e) {}
        return data;
      }
    }
  } catch (e) {}

  return null;
}

export function save(data) {
  try {
    const str = JSON.stringify(data);
    localStorage.setItem(STORAGE_KEY, str);
    localStorage.setItem(BACKUP_KEY, str);   // дублируем в бэкап
  } catch (e) {}
}
