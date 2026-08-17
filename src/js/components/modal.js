import { refreshIcons } from './icons.js';

export function openModal({ title, body, foot, wide = false, onClose } = {}) {
  const root = document.getElementById('modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.innerHTML = `
    <div class="modal ${wide ? 'modal--wide' : ''}" role="document">
      <div class="modal__head">
        <h3>${title || ''}</h3>
        <button class="modal__close" aria-label="Close dialog"><i data-lucide="X"></i></button>
      </div>
      <div class="modal__body">${body || ''}</div>
      ${foot ? `<div class="modal__foot">${foot}</div>` : ''}
    </div>`;
  root.appendChild(backdrop);
  refreshIcons();

  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('.modal__close').addEventListener('click', close);
  document.addEventListener('keydown', onKey);

  // Focus first focusable
  const first = backdrop.querySelector('input, select, textarea, button');
  if (first) first.focus();

  return { el: backdrop, close };
}

export function confirmDialog({ title, message, confirmText = 'Delete', danger = true }) {
  return new Promise((resolve) => {
    const { el: m, close } = openModal({
      title: title || 'Are you sure?',
      body: `<p class="text-muted">${message || ''}</p>`,
      foot: `
        <button class="btn btn--ghost" data-action="cancel">Cancel</button>
        <button class="btn ${danger ? 'btn--accent' : 'btn--primary'}" data-action="ok">${confirmText}</button>`,
      onClose: () => resolve(false),
    });
    m.querySelector('[data-action="cancel"]').addEventListener('click', () => {
      close();
      resolve(false);
    });
    m.querySelector('[data-action="ok"]').addEventListener('click', () => {
      close();
      resolve(true);
    });
  });
}