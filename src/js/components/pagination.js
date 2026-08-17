import { href } from '../config.js';
import { escapeHtml } from '../utils.js';

export function pagination({ page, totalPages, basePath, query = {} }) {
  if (totalPages <= 1) return '';
  const q = new URLSearchParams(query);
  const make = (p) => {
    const clone = new URLSearchParams(q);
    if (p <= 1) clone.delete('page');
    else clone.set('page', String(p));
    const qs = clone.toString();
    return href(basePath + (qs ? `?${qs}` : ''));
  };
  const window = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) {
      window.push(p);
    } else if (window[window.length - 1] !== '…') {
      window.push('…');
    }
  }
  let html = `<nav class="pagination" aria-label="Pagination">`;
  html += `<a class="pagination__btn" ${page > 1 ? `href="${make(page - 1)}"` : 'aria-disabled="true" tabindex="-1"'}>${'<'}</a>`;
  for (const p of window) {
    if (p === '…') {
      html += `<span class="pagination__info">…</span>`;
    } else {
      html += `<a class="pagination__btn" ${p === page ? 'aria-current="page"' : `href="${make(p)}"`}>${p}</a>`;
    }
  }
  html += `<a class="pagination__btn" ${page < totalPages ? `href="${make(page + 1)}"` : 'aria-disabled="true" tabindex="-1"'}>${'>'}</a>`;
  html += `</nav>`;
  return html;
}

export function emptyState({ title, text, icon = 'FolderOpen', action }) {
  return `
    <div class="state">
      <div class="state__icon"><i data-lucide="${icon}"></i></div>
      <h3>${escapeHtml(title || 'Nothing here yet')}</h3>
      <p>${escapeHtml(text || '')}</p>
      ${action || ''}
    </div>`;
}