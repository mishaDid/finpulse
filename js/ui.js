export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function fmtMoney(value, currency = '₴', decimals = 0) {
  const n = Number(value) || 0;
  const neg = n < 0;
  const abs = Math.abs(n);
  const str = abs.toLocaleString('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  return (neg ? '−' : '') + str + ' ' + currency;
}

export function parseAmount(raw) {
  if (typeof raw === 'number') return Math.round(raw * 100) / 100;
  const cleaned = String(raw).replace(/\s/g, '').replace(',', '.');
  const n = parseFloat(cleaned);
  if (!isFinite(n) || n <= 0) return 0;
  return Math.round(n * 100) / 100;
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfPeriod(period) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (period === 'day') return d.getTime();
  if (period === 'week') {
    const shift = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - shift);
    return d.getTime();
  }
  if (period === 'month') { d.setDate(1); return d.getTime(); }
  if (period === 'year') { d.setMonth(0, 1); return d.getTime(); }
  return 0;
}

export function humanDay(ts) {
  const target = new Date(ts);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - target) / 86400000);
  if (diff === 0) return 'Сегодня';
  if (diff === 1) return 'Вчера';
  return target.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

export function timeStr(ts) {
  return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function haptic(ms = 8) {
  try { navigator.vibrate?.(ms); } catch (e) {}
}

export function animateNumber(el, to, formatter, duration = 520) {
  const from = Number(el.dataset.value || 0);
  if (from === to) { el.textContent = formatter(to); return; }
  el.dataset.value = to;
  const start = performance.now();
  const reduced = document.documentElement.dataset.anim === 'off';
  if (reduced) { el.textContent = formatter(to); return; }
  const step = now => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = formatter(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = formatter(to);
  };
  requestAnimationFrame(step);
}
