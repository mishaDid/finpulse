import { state } from '../state.js';
import { setSetting } from '../actions.js';
import { CARD_STYLES } from '../data.js';
import { ensureRate, currentRate } from '../currency.js';
import { STORAGE_KEY } from '../config.js';
import { applyUpdate, checkForUpdate } from '../update.js';
import { toast, confirmModal } from '../ui.js';

let els = {};

export function mount(root) {
  root.innerHTML = `
    <div class="page-head">
      <h1>Настройки</h1>
      <p>Настройте приложение под себя</p>
    </div>

    <div class="panel">
      <div class="panel__head"><h3>Оформление</h3></div>

      <div class="setting-row">
        <div>
          <div class="setting-row__label">Тёмная тема</div>
          <div class="setting-row__hint">Комфортно для глаз в любое время</div>
        </div>
        <button class="switch" id="sw-theme"></button>
      </div>

      <div class="setting-row">
        <div>
          <div class="setting-row__label">Анимации</div>
          <div class="setting-row__hint">Плавные переходы и эффекты</div>
        </div>
        <button class="switch" id="sw-anim"></button>
      </div>

      <div class="setting-row" style="flex-direction:column;align-items:flex-start;gap:12px">
        <div>
          <div class="setting-row__label">Стиль карты</div>
          <div class="setting-row__hint">Выберите внешний вид банковской карты</div>
        </div>
        <div class="card-styles" id="card-styles">
          ${CARD_STYLES.map(s => `
            <button class="card-swatch" data-style="${s.id}" title="${s.label}"></button>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel__head"><h3>Валюта</h3></div>
      <div class="setting-row">
        <div>
          <div class="setting-row__label">Курс доллара</div>
          <div class="setting-row__hint" id="rate-info">Обновляется каждые 24 часа</div>
        </div>
        <div class="version-box">
          <span class="version-tag" id="rate-value">—</span>
          <button class="icon-btn" id="btn-refresh-rate" style="width:36px;height:36px">⟳</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel__head"><h3>Версия программы</h3></div>
      <div class="setting-row">
        <div>
          <div class="setting-row__label">Установленная версия</div>
          <div class="setting-row__hint">То, что сейчас работает у вас</div>
        </div>
        <span class="version-tag" id="ver-current">—</span>
      </div>
      <button class="btn btn--primary btn--block" id="btn-update" style="margin-top:6px">
        Обновить
      </button>
      <div class="update-notes" id="update-notes"></div>
    </div>

    <div class="panel">
      <div class="panel__head"><h3>Данные</h3></div>
      <button class="btn btn--block" id="btn-reset" style="color:var(--red)">
        Сбросить все данные
      </button>
    </div>
  `;

  els.themeSwitch = root.querySelector('#sw-theme');
  els.animSwitch = root.querySelector('#sw-anim');
  els.styles = root.querySelector('#card-styles');
  els.rateValue = root.querySelector('#rate-value');
  els.rateInfo = root.querySelector('#rate-info');
  els.notes = root.querySelector('#update-notes');
  els.verCurrent = root.querySelector('#ver-current');

  els.themeSwitch.addEventListener('click', () => {
    setSetting('theme', state.settings.theme === 'dark' ? 'light' : 'dark');
  });

  els.animSwitch.addEventListener('click', () => {
    setSetting('animations', !state.settings.animations);
  });

  els.styles.addEventListener('click', e => {
    const sw = e.target.closest('[data-style]');
    if (!sw) return;
    setSetting('cardStyle', sw.dataset.style);
  });

  root.querySelector('#btn-refresh-rate').addEventListener('click', async () => {
    await ensureRate(true);
    toast('Курс обновлён', 'success');
    render();
  });

  root.querySelector('#btn-update').addEventListener('click', async () => {
    if (state.meta.update) {
      // Есть известная новая версия — применяем
      await applyUpdate();
    } else {
      // Плашки нет — пробуем проверить ещё раз
      const data = await checkForUpdate();
      if (!data) {
        toast('У вас последняя версия');
        render();
      }
    }
  });

  root.querySelector('#btn-reset').addEventListener('click', async () => {
    const ok = await confirmModal(
      'Сбросить все данные?',
      'Все операции, цели и настройки будут удалены безвозвратно.'
    );
    if (!ok) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });
}

export function render() {
  if (!els.themeSwitch) return;

  els.themeSwitch.classList.toggle('is-on', state.settings.theme === 'dark');
  els.animSwitch.classList.toggle('is-on', state.settings.animations);

  els.styles.querySelectorAll('[data-style]').forEach(sw => {
    sw.classList.toggle('is-active', sw.dataset.style === state.settings.cardStyle);
  });

  const rate = currentRate();
  els.rateValue.textContent = rate.toFixed(2) + ' ₴';

  if (state.settings.rateAt) {
    const d = new Date(state.settings.rateAt);
    els.rateInfo.textContent = 'Обновлён ' +
      d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) +
      ' в ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  // Текущая установленная версия — из appliedVersion
  els.verCurrent.textContent = 'v' + (state.meta.appliedVersion || '1.0.0');

  const upd = state.meta.update;
  if (upd && upd.version !== state.meta.appliedVersion) {
    els.notes.textContent =
      `⚡ Доступна новая версия ${upd.version}. Нажмите «Обновить» — ваши данные сохранятся.` +
      (upd.notes ? ` Что нового: ${upd.notes}` : '');
    els.notes.classList.add('is-visible');
  } else {
    els.notes.textContent = '';
    els.notes.classList.remove('is-visible');
  }
}
