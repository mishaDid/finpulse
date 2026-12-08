import { state } from '../state.js';
import { deleteTransaction } from '../actions.js';
import { fmtMoney, dayKey, humanDay } from '../utils.js';
import { txRow, emptyState } from '../components.js';
import { confirmModal, toast } from '../ui.js';

let els = {};
let filter = 'all';

export function mount(root) {
  root.innerHTML = `
    <div class="page-head">
      <h1>История</h1>
      <p>Все ваши операции</p>
    </div>
    <div class="filter-row" id="filters">
      <button class="chip is-active" data-f="all">Все</button>
      <button class="chip" data-f="income">Доходы</button>
      <button class="chip" data-f="expense">Расходы</button>
    </div>
    <div id="history-list"></div>
  `;

  els.list = root.querySelector('#history-list');

  root.querySelector('#filters').addEventListener('click', e => {
    const btn = e.target.closest('[data-f]');
    if (!btn) return;
    filter = btn.dataset.f;
    root.querySelectorAll('#filters .chip').forEach(c =>
      c.classList.toggle('is-active', c === btn)
    );
    render();
  });
}

export function render() {
  if (!els.list) return;
  els.list.innerHTML = '';

  let txs = state.transactions;
  if (filter !== 'all') txs = txs.filter(t => t.type === filter);

  if (!txs.length) {
    els.list.appendChild(emptyState('📭', 'Операций не найдено.'));
    return;
  }

  // Группировка по дням
  const groups = new Map();
  txs.forEach(t => {
    const key = dayKey(t.ts);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  });

  [...groups.entries()].forEach(([key, list]) => {
    const sum = list.reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0);

    const group = document.createElement('div');
    group.className = 'day-group';

    const head = document.createElement('div');
    head.className = 'day-group__head';
    head.innerHTML = `
      <span>${humanDay(list[0].ts)}</span>
      <span class="day-group__sum" style="color:${sum >= 0 ? 'var(--green)' : 'var(--red)'}">
        ${sum >= 0 ? '+' : '−'}${fmtMoney(Math.abs(sum))}
      </span>
    `;
    group.appendChild(head);

    const wrapper = document.createElement('div');
    wrapper.className = 'tx-list';

    list.forEach(tx => {
      wrapper.appendChild(txRow(tx, {
        withDelete: true,
        onDelete: async () => {
          const ok = await confirmModal('Удалить операцию?', 'Это действие нельзя отменить.');
          if (ok) {
            deleteTransaction(tx.id);
            toast('Операция удалена', 'success');
          }
        }
      }));
    });

    group.appendChild(wrapper);
    els.list.appendChild(group);
  });
}
