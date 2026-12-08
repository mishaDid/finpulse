import { state, update } from './state.js';
import { APP_VERSION } from './config.js';

function clearUpdateState() {
  if (state.meta.update) {
    update(s => { s.meta.update = null; });
  }
}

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
    } else {
      // версии совпадают — старую плашку убираем
      clearUpdateState();
    }
  } catch (e) {
    /* нет сети */
  }
  return null;
}

export async function applyUpdate() {
  // Сначала стираем уведомление, чтобы оно не вернулось после reload
  clearUpdateState();

  try {
    // 1. Чистим все кеши
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }

    // 2. Заставляем SW проверить обновление и ждём активации нового
    if (navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update().catch(() => {});

        await new Promise(resolve => {
          const done = () => resolve();
          const timeout = setTimeout(done, 3000);

          // Если уже ждёт активации — просим пропустить ожидание
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }

          // Ждём, пока новый SW не станет контроллером
          if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.addEventListener('controllerchange', () => {
              clearTimeout(timeout);
              done();
            }, { once: true });
          }

          // Ловим установку прямо сейчас
          reg.addEventListener('updatefound', () => {
            const sw = reg.installing;
            if (!sw) return;
            sw.addEventListener('statechange', () => {
              if (sw.state === 'activated') {
                clearTimeout(timeout);
                done();
              }
            });
          });
        });
      }
    }
  } catch (e) { /* ignore */ }

  location.reload();
}
