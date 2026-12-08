export function initGuards() {
  // Запрет выделения текста (кроме полей ввода)
  document.addEventListener('selectstart', e => {
    if (!e.target.closest('input, textarea')) e.preventDefault();
  });

  // Запрет копирования
  document.addEventListener('copy', e => {
    if (!e.target.closest('input, textarea')) e.preventDefault();
  });
  document.addEventListener('cut', e => {
    if (!e.target.closest('input, textarea')) e.preventDefault();
  });

  // Запрет контекстного меню
  document.addEventListener('contextmenu', e => e.preventDefault());

  // Запрет pinch-zoom (iOS Safari)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(evt => {
    document.addEventListener(evt, e => e.preventDefault(), { passive: false });
  });

  // Запрет Ctrl + колесо (зум на десктопе)
  document.addEventListener('wheel', e => {
    if (e.ctrlKey) e.preventDefault();
  }, { passive: false });

  // Блокировка поворота экрана
  lockOrientation();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lockOrientation();
  });

  // Блокировка прокрутки "резинкой" на iOS
  document.body.addEventListener('touchmove', e => {
    if (!e.target.closest('.view, .modal')) e.preventDefault();
  }, { passive: false });
}

async function lockOrientation() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      await screen.orientation.lock('portrait');
    }
  } catch (e) {
    /* браузер не поддерживает — работает CSS-заглушка */
  }
}
