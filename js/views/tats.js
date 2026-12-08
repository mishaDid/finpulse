import { state } from '../state.js';
import { startOfPeriod, fmtMoney, dayKey } from '../utils.js';
import { findCategory, CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../data.js';
import { drawGroupedBars } from '../charts.js';

let els = {};
let period = 'month';

const PERIOD_INDEX = { day: 0, week: 1, month: 2, year: 3 };

export function mount(root) {
  root.innerHTML = `
    <div class="page-head">
      <h1>Статистика</h1>
      <p>Полная картина ваших финансов</p>
    </div>

    <div class="segmented" id="period-seg">
      <span class="segmented__thumb" id="seg-thumb" style="--i:2"></span>
      <button data-p="day">День</button>
      <button data-p="week">Неделя</button>
      <button data-p="month" class="is-active">Месяц</button>
      <button data-p="year">Год</button>
    </div>

    <div class="stat-cards" id="stat-cards"></div>

    <div class="panel">
      <div class="panel__head">
        <h3 id="chart-title">Динамика</h3>
      </div>
      <canvas class="chart" id="chart"></canvas>
    </div>

    <div class="panel">
      <div class="panel__head"><h3>Расходы по категориям</h3></div>
      <div class="cat-list" id="cat-list"></div>
    </div>
  `;

  els.cards = root.querySelector('#stat-cards');
  els.chart = root.querySelector('#chart');
  els.catList = root.querySelector('#cat-list');
  els.chartTitle = root.querySelector('#chart-title');
  els.thumb = root.querySelector('#seg-thumb');

  root.querySelector('#period-seg').addEventListener('click', e => {
    const btn = e.target.closest('button[data-p]');
    if (!btn) return;
    period = btn.dataset.p;
    root.querySelectorAll('#period-seg button').forEach(b =>
      b.classList.toggle('is-active', b === btn)
    );
    els.thumb.style.setProperty('--i', PERIOD_INDEX[period]);
    render();
  });
}

export function render() {
  if (!els.cards) return;

  const from = startOfPeriod(period);
  const txs = state.transactions.filter(t => t.ts >= from);

  const income = txs.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const diff = income - expense;

  els.cards.innerHTML = `
    <div class="stat-card">
      <div class="stat-card__label">Доход</div>
      <div class="stat-card__value green">${fmtMoney(income)}</div>
    </div>
    <div class="stat-card">
      <div class="stat-card__label">Расход</div>
      <div class="stat-card__value red">${fmtMoney(expense)}</div>
    </div>
    <div class="stat-card stat-card--wide">
      <div class="stat-card__label">Итог за период</div>
      <div class="stat-card__value ${diff >= 0 ? 'green' : 'red'}">
        ${diff >= 0 ? '+' : '−'}${fmtMoney(Math.abs(diff))}
      </div>
    </div>
  `;

  renderChart();
  renderCategories(txs);
}

function bucketsForPeriod() {
  if (period === 'year') {
    const out = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push({
        label: d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''),
        start: d.getTime(),
        end: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
      });
    }
    return out;
  }

  const days = period === 'month' ? 30 : 7;
  const out = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const start = d.getTime();
    const end = start + 86400000;
    out.push({
      label: d.toLocaleDateString('ru-RU', { day: 'numeric' }),
      start,
      end
    });
  }
  return out;
}

function renderChart() {
  const buckets = bucketsForPeriod();
  const incomeValues = [];
  const expenseValues = [];

  buckets.forEach(b => {
    let inc = 0, exp = 0;
    for (const t of state.transactions) {
      if (t.ts >= b.start && t.ts < b.end) {
        if (t.type === 'income') inc += t.amount;
        else exp += t.amount;
      }
    }
    incomeValues.push(inc);
    expenseValues.push(exp);
  });

  els.chartTitle.textContent =
    period === 'year' ? 'Последние 12 месяцев' :
    period === 'month' ? 'Последние 30 дней' : 'Последние 7 дней';

  drawGroupedBars(els.chart, buckets.map(b => b.label), incomeValues, expenseValues);
}

function renderCategories(txs) {
  const expenseTxs = txs.filter(t => t.type === 'expense');
  const map = new Map();

  expenseTxs.forEach(t => {
    const key = t.cat || 'other';
    map.set(key, (map.get(key) || 0) + t.amount);
  });

  const total = [...map.values()].reduce((a, b) => a + b, 0);

  if (!map.size) {
    els.catList.innerHTML = `<div class="empty" style="padding:24px 0">
      <div class="empty__icon">📊</div>
      <div class="empty__text">Нет расходов за этот период</div>
    </div>`;
    return;
  }

  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);

  els.catList.innerHTML = sorted.map(([catId, sum]) => {
    const meta = findCategory(catId, 'expense');
    const color = CATEGORY_COLORS[catId] || '#7c5cff';
    const pct = total ? Math.round((sum / total) * 100) : 0;
    return `
      <div class="cat-item">
        <div class="cat-item__head">
          <div class="cat-item__name">${meta.emoji} ${meta.label}</div>
          <div class="cat-item__val">${fmtMoney(sum)} · ${pct}%</div>
        </div>
        <div class="cat-item__track">
          <div class="cat-item__fill" style="background:${color}" data-w="${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  requestAnimationFrame(() => {
    els.catList.querySelectorAll('.cat-item__fill').forEach(el => {
      el.style.width = el.dataset.w;
    });
  });
}
