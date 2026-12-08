import { findCategory } from './data.js';
import { fmtMoney, timeStr } from './utils.js';

export function txRow(tx, { withDelete = false, onDelete = null } = {}) {
  const meta = findCategory(tx.cat, tx.type);
  const isIncome = tx.type === 'income';
  const row = document.createElement('div');
  row.className = 'tx-row';
  row.innerHTML = `
    <div class="tx-row__icon">${meta.emoji}</div>
    <div class="tx-row__body">
      <div class="tx-row__title">${escapeHtml(tx.note || meta.label)}</div>
      <div class="tx-row__sub">${meta.label} · ${timeStr(tx.ts)}</div>
    </div>
    <div class="tx-row__amount ${isIncome ? 'income' : 'expense'}">
      ${isIncome ? '+' : '−'}${fmtMoney(tx.amount)}
    </div>
  `;
  if (withDelete) {
    const del = document.createElement('button');
    del.className = 'tx-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'Удалить');
    del.addEventListener('click', e => {
      e.stopPropagation();
      onDelete?.(tx);
    });
    row.appendChild(del);
  }
  return row;
}

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}

export function emptyState(icon, text) {
  const div = document.createElement('div');
  div.className = 'empty';
  div.innerHTML = `<div class="empty__icon">${icon}</div><div class="empty__text">${text}</div>`;
  return div;
}
