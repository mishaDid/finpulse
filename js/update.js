import { state, update, flushSave } from './state.js';

export async function checkForUpdate() {
  try {
    const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();

    const serverVersion = data?.version;
    const applied = state.meta.appliedVersion;

    if (serverVersion && serverVersion !== applied) {
      update(s => {
        s.meta.update = {
          version: serverVersion,
          notes: data.notes || ''
        };
      });
      return data;
    } else {
      // Версия совпадает с установленной — плашку убираем
      if (state.meta.update) {
        update(s => { s.meta.update = null; });
      }
    }
  } catch (e) { /* нет сети — оставляем как есть */ }
  return null;
}

export async function applyUpdate() {
  const upd = state.meta.update;
  if (!upd) return;

  // 1. Фиксируем новую версию и СРАЗУ синхронно сохраняем
  update(s => {
    s.meta.appliedVersion = upd.version;
    s.meta.update = null;
  });
  flushSave();

  // 2. Жёсткий сброс кешей
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } catch (e) {}

  // 3. Снимаем регистрацию всех Service Worker
  try {
    if (navigator.serviceWorker) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
  } catch (e) {}

  // 4. Перезагрузка с cache-busting параметром — гарантированно тянем с сервера
  const url = new URL(location.href);
  url.searchParams.set('_r', Date.now());
  location.replace(url.toString());
}
