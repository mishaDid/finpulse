import { state, update } from './state.js';
import { APP_VERSION } from './config.js';

export async function checkForUpdate() {
  try {
    const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.version && data.version !== APP_VERSION) {
      update(s => {
        s.meta.update = {
          version: data.version,
          notes: data.notes || ''
        };
      });
      return data;
    }
  } catch (e) {
    /* нет сети */
  }
  return null;
}

export async function applyUpdate() {
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.update().catch(() => {});
  } catch (e) { /* ignore */ }

  // Данные в localStorage не трогаем — они сохранятся
  location.reload();
}
