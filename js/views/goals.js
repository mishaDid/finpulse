import { state } from '../state.js';
import { addGoal, deleteGoal, contributeToGoal } from '../actions.js';
import { fmtMoney, parseAmount, haptic } from '../utils.js';
import { openModal, toast, confirmModal } from '../ui.js';
import { GOAL_EMOJIS } from '../data.js';

let els = {};

export function mount(root) {
  root.innerHTML = `
    <div class="page-head">
      <h1>Цели</h1>
      <p>Копите на мечту осознанно</p>
    </div>
    <button class="btn btn--primary btn--block" id="btn-add-goal">＋ Поставить цель</button>
    <div class="goals" id="goals-list"></div>
  `;

  els.list = root.querySelector('#goals-list');

  root.querySelector('#btn-add-goal').addEventListener('click', () => {
    haptic();
    openGoalModal();
  });
}

export function render() {
  if (!els.list) return;
  els.list.innerHTML = '';

  if (!state.goals.length) {
    els.list.innerHTML = `
      <div class="empty">
        <div class="empty__icon">🎯</div>
        <div class="empty__text">Пока нет целей.<br>Поставьте первую и начните копить!</div>
      </div>`;
    return;
  }

  state.goals.forEach(goal => {
    const pct = Math.min(100, Math.round((goal.saved / goal.target) * 100));
    const left = Math.max(0, goal.target - goal.saved);

    const card = document.createElement('div');
    card.className = 'goal-card';
    card.innerHTML = `
      <div class="goal-card__head">
        <div class="goal-card__emoji">${goal.emoji}</div>
        <div class="goal-card__info">
          <div class="goal-card__title">${escapeHtml(goal.title)}</div>
          <div class="goal-card__sub">${fmtMoney(goal.saved)} из ${fmtMoney(goal.target)}</div>
        </div>
        <button class="goal-card__del" data-del>✕</button>
      </div>
      <div class="progress"><div class="progress__bar" data-w="${pct}%"></div></div>
      ${deadlineHTML(goal)}
      <div class="goal-card__foot">
        <span class="goal-card__pct">${pct}%</span>
        ${left > 0
          ? `<button class="btn btn--sm" data-add>＋ Добавить деньги</button>`
          : `<span class="goal-card__done">Цель достигнута 🎉</span>`}
      </div>
    `;

    requestAnimationFrame(() => {
      const bar = card.querySelector('.progress__bar');
      if (bar) bar.style.width = bar.dataset.w;
    });

    card.querySelector('[data-add]')?.addEventListener('click', () => {
      haptic();
      openContributeModal(goal);
    });

    card.querySelector('[data-del]').addEventListener('click', async () => {
      const ok = await confirmModal(
        'Удалить цель?',
        `«${escapeHtml(goal.title)}» будет удалена, накопленные ${fmtMoney(goal.saved)} вернутся на баланс.`
      );
      if (ok) {
        deleteGoal(goal.id);
        toast('Цель удалена', 'success');
      }
    });

    els.list.appendChild(card);
  });
}

/* ── Дедлайн: форматирование ── */

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric'
  }).replace('.', '');
}

function daysUntil(ts) {
  if (!ts) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(ts);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}

function deadlineText(days) {
  if (days < 0) return `просрочено на ${-days} дн.`;
  if (days === 0) return 'сегодня дедлайн!';
  if (days === 1) return 'остался 1 день';
  if (days < 5) return `осталось ${days} дня`;
  return `осталось ${days} дн.`;
}

function deadlineHTML(goal) {
  if (!goal.deadline) return '';
  const days = daysUntil(goal.deadline);
  const overdue = days < 0;
  return `
    <div class="goal-card__deadline ${overdue ? 'is-overdue' : ''}">
      📅 до ${formatDate(goal.deadline)} · ${deadlineText(days)}
    </div>
  `;
}

/* ── Создание цели ── */

function openGoalModal() {
  let emoji = GOAL_EMOJIS[0];

  openModal(`
    <div class="modal__head">
      <h3>Новая цель</h3>
      <button class="modal__close" data-close>✕</button>
    </div>

    <div class="modal__label">Иконка</div>
    <div class="emoji-picker" id="goal-emojis">
      ${GOAL_EMOJIS.map((e, i) => `
        <button class="${i === 0 ? 'is-active' : ''}" data-emoji="${e}">${e}</button>
      `).join('')}
    </div>

    <div class="modal__label">Что хотите достичь</div>
    <input class="text-input" id="goal-title" placeholder="Например: Новый телефон" maxlength="40" autocomplete="off" />

    <div class="modal__label">Сумма цели, ₴</div>
    <input class="text-input" id="goal-target" inputmode="decimal" placeholder="0" autocomplete="off" />

    <div class="modal__label">Уже накоплено, ₴</div>
    <input class="text-input" id="goal-saved" inputmode="decimal" placeholder="0" autocomplete="off" />

    <div class="modal__label">К какому числу достичь (необязательно)</div>
    <input class="text-input" id="goal-deadline" type="date" />

    <button class="btn btn--primary btn--block" id="goal-save" style="margin-top:20px">Создать цель</button>
  `, {
    onMount(modal, close) {
      const picker = modal.querySelector('#goal-emojis');
      picker.addEventListener('click', e => {
        const btn = e.target.closest('button[data-emoji]');
        if (!btn) return;
        picker.querySelectorAll('button').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        emoji = btn.dataset.emoji;
        haptic(5);
      });

      modal.querySelector('#goal-save').addEventListener('click', () => {
        const title = modal.querySelector('#goal-title').value.trim();
        const target = parseAmount(modal.querySelector('#goal-target').value);
        const saved = parseAmount(modal.querySelector('#goal-saved').value);
        const deadlineRaw = modal.querySelector('#goal-deadline').value;

        if (!title) {
          modal.querySelector('#goal-title').style.borderColor = 'var(--red)';
          return;
        }
        if (target <= 0) {
          modal.querySelector('#goal-target').style.borderColor = 'var(--red)';
          return;
        }

        // YYYY-MM-DD → timestamp конца дня
        const deadline = deadlineRaw
          ? new Date(deadlineRaw + 'T23:59:59').getTime()
          : null;

        addGoal({ title, target, saved, emoji, deadline });
        haptic(12);
        close();
        toast('Цель создана 🎯', 'success');
      });
    }
  });
}

function openContributeModal(goal) {
  const left = Math.max(0, goal.target - goal.saved);

  openModal(`
    <div class="modal__head">
      <h3>${goal.emoji} ${escapeHtml(goal.title)}</h3>
      <button class="modal__close" data-close>✕</button>
    </div>
    <p class="modal__hint">
      Осталось накопить <b>${fmtMoney(left)}</b>.<br>
      На балансе: <b>${fmtMoney(state.balance)}</b>. Сумма спишется с баланса.
    </p>
    <div class="amount-field">
      <input class="amount-input" id="c-amount" inputmode="decimal" placeholder="0" autocomplete="off" />
      <span class="amount-cur">₴</span>
    </div>
    <button class="btn btn--primary btn--block" id="c-save" style="margin-top:18px">Отложить</button>
  `, {
    onMount(modal, close) {
      const input = modal.querySelector('#c-amount');
      setTimeout(() => input.focus(), 320);

      modal.querySelector('#c-save').addEventListener('click', () => {
        const amount = parseAmount(input.value);
        const res = contributeToGoal(goal.id, amount);

        if (!res.ok) {
          if (res.reason === 'balance') toast('Недостаточно средств на балансе', 'error');
          else input.style.borderColor = 'var(--red)';
          return;
        }

        haptic(14);
        close();
        toast('Деньги отложены 💪', 'success');
      });
    }
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}
