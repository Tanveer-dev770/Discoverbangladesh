import { refreshIcons } from './icons.js';

let timers = new Map();

export function toast(message, type = 'info', title = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const icons = { success: 'CheckCircle2', error: 'AlertTriangle', info: 'Info' };
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `
    <i data-lucide="${icons[type] || icons.info}"></i>
    <div>
      ${title ? `<strong>${title}</strong><br/>` : ''}
      <span>${message}</span>
    </div>`;
  root.appendChild(el);
  refreshIcons();
  const remove = () => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 320);
  };
  const t = setTimeout(remove, 3800);
  el.addEventListener('click', () => {
    clearTimeout(t);
    remove();
  });
  // keep a max of 4 toasts
  const children = root.children;
  while (children.length > 4) children[0].remove();
}

export const toastSuccess = (m) => toast(m, 'success');
export const toastError = (m) => toast(m, 'error');
export const toastInfo = (m) => toast(m, 'info');