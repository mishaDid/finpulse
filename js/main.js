import { state, subscribe } from './state.js';
import { initRouter, registerView, currentView } from './router.js';
import { initGuards } from './guards.js';
import { ensureRate } from './currency.js';
import { checkForUpdate } from './update.js';
import { APP_NAME } from './config.js';

import * as home from './views/home.js';
import * as stats from './views/stats.js';
import * as goals from './views/goals.js';
import * as history from './views/history.js';
import * as settings from './views/settings.js';

const modules = { home, stats, goals, history, settings };

function applyTheme() {
  const { theme, animations } = state.settings;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.anim = animations ? 'on' : 'off';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#070a12' : '#eef1f9');

  const icon = document.getElementById('theme-icon');
  if (icon) icon.textContent = theme === 'dark' ? '🌙' : '☀️';
}

function updateTopbar() {
  const sub = document.getElementById('topbar-sub');
  if (!sub) return;
  const today = new Date();
  sub.textContent = today.toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}

function init() {
  initGuards();
  initRouter();

  // Монтируем все разделы один раз
  Object.entries(modules).forEach(([name, mod]) => {
    const root = document.getElementById('view-' + name);
    mod.mount(root);
    registerView(name, () => mod.render());
  });

  applyTheme();
  updateTopbar();

  // Первый рендер
  modules.home.render();

  // Реакция на изменение состояния
  subscribe(() => {
    applyTheme();
    const active = currentView();
    modules[active]?.render();
  });

  // Кнопка темы в шапке
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const { setSetting } = window.__finpulse__ || {};
    import('./actions.js').then(({ setSetting }) => {
      setSetting('theme', state.settings.theme === 'dark' ? 'light' : 'dark');
    });
  });

  // Курс валют + проверка обновлений
  ensureRate();
  checkForUpdate();

  // Регистрация Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch(() => {});
    });
  }

  // Тема по системе при первом запуске
  if (!localStorage.getItem('finpulse.data.v1')) {
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    import('./actions.js').then(({ setSetting }) => {
      setSetting('theme', prefersLight ? 'light' : 'dark');
    });
  }

  document.title = APP_NAME;
}

document.addEventListener('DOMContentLoaded', init);
