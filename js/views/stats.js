import { load, save } from './storage.js';
import { FALLBACK_RATE, APP_VERSION } from './config.js';

const defaults = () => ({
  balance: 0,
  transactions: [],
  goals: [],
  settings: {
    theme: 'dark',
    cardStyle: 'aurora',
    animations: true,
    rate: FALLBACK_RATE,
    rateAt: 0
  },
  meta: {
    createdAt: Date.now(),
    appliedVersion: null,
    update: null
  }
});

function merge(base, patch) {
  if (!patch) return base;
  return {
    ...base,
    ...patch,
    transactions: Array.isArray(patch.transactions) ? patch.transactions : base.transactions,
    goals: Array.isArray(patch.goals) ? patch.goals : base.goals,
    settings: { ...base.settings, ...(patch.settings || {}) },
    meta: { ...base.meta, ...(patch.meta || {}) }
  };
}

export const state = merge(defaults(), load());

// Первый запуск: фиксируем текущую версию как применённую
if (!state.meta.appliedVersion) {
  state.meta.appliedVersion = APP_VERSION;
  save(state);
}

const subscribers = new Set();
let saveTimer = null;

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function emit() {
  subscribers.forEach(fn => {
    try { fn(state); } catch (e) { console.error(e); }
  });
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => save(state), 120);
}

export function update(mutator) {
  mutator(state);
  scheduleSave();
  emit();
}

// Синхронное сохранение — важно для hard-reset перед reload
export function flushSave() {
  clearTimeout(saveTimer);
  save(state);
}
