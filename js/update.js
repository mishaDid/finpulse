import { state, update, flushSave } from './state.js';
import { APP_VERSION } from './config.js';

export async function checkForUpdate() {
  try {
    const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();

    if (data?.version && data.version !== APP_VERSION) {
      update(s => {
        s.meta.update = { version: data.version, notes: data.notes || '' };
      });
      return data;
    } else {
      if (state.meta.update) update(s => { s.meta.update = null; });
    }
  } catch (e) {}
  return null;
}

export async function applyUpdate() {
  // Сохраняем всё синхронно — данные не потеряются ни при каком раскладе
  flushSave();

  // Сразу убираем плашку (если reload не случится, она не будет висеть)
  update(s => { s.meta.update = null; });

  // Чистим кеши
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } catch (e) {}

  // Форсируем обновление Service Worker
  try {
    if (navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update().catch(() => {});
        if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    }
  } catch (e) {}

  // Перезагрузка ТОЛЬКО через reload, без query — PWA остаётся PWA
  let done = false;
  const reload = () => {
    if (done) return;
    done = true;
    location.reload();
  };

  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
  }
  setTimeout(reload, 2500);
}
