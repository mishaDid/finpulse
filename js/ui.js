export function openModal(innerHTML, options = {}) {
  const root = document.getElementById('modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal ${options.className || ''}" role="dialog">${innerHTML}</div>`;
  root.appendChild(backdrop);

  const modal = backdrop.firstElementChild;
  const close = () => {
    backdrop.classList.remove('is-open');
    setTimeout(() => backdrop.remove(), 320);
  };

  requestAnimationFrame(() => backdrop.classList.add('is-open'));
  backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });

  modal.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', close));

  options.onMount?.(modal, close);
  return close;
}

export function toast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-show'));
  setTimeout(() => {
    el.classList.remove('is-show');
    setTimeout(() => el.remove(), 320);
  }, 2100);
}

export function confirmModal(title, text, confirmLabel = 'Удалить') {
  return new Promise(resolve => {
    openModal(`
      <div class="modal__head">
        <h3>${title}</h3>
        <button class="modal__close" data-close>✕</button>
      </div>
      <p class="modal__hint">${text}</p>
      <div style="display:flex;gap:10px;margin-top:6px">
        <button class="btn" style="flex:1" data-close>Отмена</button>
        <button class="btn btn--primary" style="flex:1" id="confirm-yes">${confirmLabel}</button>
      </div>
    `, {
      onMount(modal, close) {
        modal.querySelector('#confirm-yes').addEventListener('click', () => {
          close();
          resolve(true);
        });
        modal.querySelectorAll('[data-close]').forEach(b =>
          b.addEventListener('click', () => resolve(false))
        );
      }
    });
  });
}
