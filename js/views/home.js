import { state } from '../state.js';
import { addTransaction, setBalance } from '../actions.js';
import { fmtMoney, parseAmount, animateNumber, haptic } from '../utils.js';
import { openModal, toast } from '../ui.js';
import { txRow, emptyState } from '../components.js';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../data.js';
import { toUsd, currentRate } from '../currency.js';
import { goTo } from '../router.js';

let els = {};

export function mount(root) {
  root.innerHTML = `
    <div class="home">
      <div class="bank-card" id="bank-card" data-style="aurora">
        <div class="bank-card__glare"></div>
        <div class="bank-card__top">
          <div class="bank-card__brand">
            <img class="bank-card__logo" src="assets/logo.svg" alt="" />
            <span>ФинПульс</span>
          </div>
          <div class="bank-card__avatar">
            <img src="assets/avatar.svg" alt="Аватар" />
          </div>
        </div>
        <div class="bank-card__mid">
          <div class="bank-card__label">Общий баланс</div>
          <div class="bank-card__amount" id="card-amount" data-value="0">0 ₴</div>
          <div class="bank-card__usd" id="card-usd">≈ $0</div>
        </div>
        <div class="bank-card__bottom">
          <span class="bank-card__number">•••• •••• •••• 2025</span>
          <span class="bank-card__valid">VALID<br>THRU 12/29</span>
        </div>
        <div class="bank-card__shine"></div>
      </div>

      <button class="card-edit" id="card-edit">✎ Установить сумму вручную</button>

      <div class="home-actions">
        <button class="big-action big-action--income" id="btn-income">
          <span class="big-action__icon">↑</span>
          <span class="big-action__label">Доход</span>
        </button>
        <button class="big-action big-action--expense" id="btn-expense">
          <span class="big-action__icon">↓</span>
          <span class="big-action__label">Расход</span>
        </button>
      </div>

      <div class="section-head">
        <h2>Последние операции</h2>
        <button class="link-btn" id="to-history">Все →</button>
      </div>
      <div class="tx-list" id="recent-list"></div>
    </div>
  `;

  els.card = root.querySelector('#bank-card');
  els.amount = root.querySelector('#card-amount');
  els.usd = root.querySelector('#card-usd');
  els.recent = root.querySelector('#recent-list');

  root.querySelector('#btn-income').addEventListener('click', () => {
    haptic();
    openTransactionModal('income');
  });

  root.querySelector('#btn-expense').addEventListener('click', () => {
    haptic();
    openTransactionModal('expense');
  });

  root.querySelector('#card-edit').addEventListener('click', () => {
    haptic();
    openManualBalanceModal();
  });

  root.querySelector('#to-history').addEventListener('click', () => goTo('history'));
}

export function render() {
  if (!els.card) return;

  els.card.dataset.style = state.settings.cardStyle;

  animateNumber(els.amount, state.balance, v => fmtMoney(v, '₴', 0));

  const usd = toUsd(state.balance);
  els.usd.textContent = '≈ ' + fmtMoney(usd, '$', 2);

  renderRecent();
}

function renderRecent() {
  els.recent.innerHTML = '';
  const items = state.transactions.slice(0, 5);

  if (!items.length) {
    els.recent.appendChild(emptyState('🧾', 'Пока нет операций.<br>Добавьте первый доход или расход.'));
    return;
  }

  items.forEach(tx => els.recent.appendChild(txRow(tx)));
}

function openManualBalanceModal() {
  openModal(`
    <div class="modal__head">
      <h3>Сумма на карте</h3>
      <button class="modal__close" data-close>✕</button>
    </div>
    <p class="modal__hint">Введите сумму, которая сейчас лежит на карте. Баланс обновится без создания дохода.</p>
    <div class="amount-field">
      <input class="amount-input" id="m-amount" inputmode="decimal" placeholder="0" autocomplete="off" value="${state.balance || ''}" />
      <span class="amount-cur">₴</span>
    </div>
    <button class="btn btn--primary btn--block" id="m-save" style="margin-top:18px">Сохранить</button>
  `, {
    onMount(modal, close) {
      const input = modal.querySelector('#m-amount');
      setTimeout(() => input.focus(), 320);

      modal.querySelector('#m-save').addEventListener('click', () => {
        const value = parseAmount(input.value);
        setBalance(value);
        close();
        toast('Баланс обновлён', 'success');
      });
    }
  });
}

function openTransactionModal(type) {
  const isIncome = type === 'income';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  let selected = categories[0].id;

  openModal(`
    <div class="modal__head">
      <h3>${isIncome ? 'Доход' : 'Расход'}</h3>
      <button class="modal__close" data-close>✕</button>
    </div>
    <div class="amount-field">
      <input class="amount-input" id="tx-amount" inputmode="decimal" placeholder="0" autocomplete="off" />
      <span class="amount-cur">₴</span>
    </div>
    <div class="modal__label">${isIncome ? 'Источник дохода' : 'Причина расхода'}</div>
    <div class="chips" id="tx-chips">
      ${categories.map((c, i) => `
        <button class="chip ${i === 0 ? 'is-active' : ''}" data-cat="${c.id}">
          <span class="emoji">${c.emoji}</span>${c.label}
        </button>
      `).join('')}
    </div>
    <div class="modal__label">Комментарий</div>
    <input class="text-input" id="tx-note" placeholder="Необязательно" autocomplete="off" maxlength="40" />
    <button class="btn btn--primary btn--block" id="tx-save" style="margin-top:20px">
      ${isIncome ? 'Добавить доход' : 'Добавить расход'}
    </button>
  `, {
    onMount(modal, close) {
      const input = modal.querySelector('#tx-amount');
      const note = modal.querySelector('#tx-note');
      const chips = modal.querySelector('#tx-chips');

      setTimeout(() => input.focus(), 320);

      chips.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        chips.querySelectorAll('.chip').forEach(c => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        selected = chip.dataset.cat;
        haptic(5);
      });

      modal.querySelector('#tx-save').addEventListener('click', () => {
        const amount = parseAmount(input.value);
        if (amount <= 0) {
          input.style.borderColor = 'var(--red)';
          return;
        }
        addTransaction({ type, amount, cat: selected, note: note.value });
        haptic(12);
        close();
        toast(isIncome ? 'Доход добавлен' : 'Расход добавлен', 'success');
      });
    }
  });
}
