const views = ['home', 'stats', 'goals', 'history', 'settings'];
let current = 'home';
const listeners = new Map();

export function registerView(name, onActivate) {
  listeners.set(name, onActivate);
}

export function currentView() {
  return current;
}

export function goTo(name) {
  if (!views.includes(name) || name === current) return;

  const oldEl = document.getElementById('view-' + current);
  const newEl = document.getElementById('view-' + name);
  if (!oldEl || !newEl) return;

  oldEl.classList.remove('is-active');
  newEl.scrollTop = 0;
  newEl.classList.add('is-active');

  current = name;
  updateTabbar();
  listeners.get(name)?.();
  window.dispatchEvent(new CustomEvent('viewchange', { detail: name }));
}

function updateTabbar() {
  const idx = views.indexOf(current);
  const indicator = document.getElementById('tab-indicator');
  if (indicator) indicator.style.setProperty('--idx', idx);

  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('is-active', tab.dataset.tab === current);
  });
}

export function initRouter() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => goTo(tab.dataset.tab));
  });
  updateTabbar();
  const home = document.getElementById('view-home');
  if (home) home.classList.add('is-active');
}
