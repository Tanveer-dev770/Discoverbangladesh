import { escapeHtml } from '../utils.js';
import { refreshIcons } from './icons.js';

export function galleryLightbox(images, startIndex = 0) {
  const root = document.getElementById('modal-root');
  const items = images.map((img) => ({ url: img.url || img, alt: img.alt || '' }));
  let index = startIndex;

  const overlay = document.createElement('div');
  overlay.className = 'lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  const render = () => {
    const current = items[index];
    overlay.innerHTML = `
      <div class="lightbox__bar">
        <span class="lightbox__caption">${escapeHtml(current.alt) || `Image ${index + 1} of ${items.length}`}</span>
        <div class="lightbox__controls">
          <button class="lightbox__btn" data-lightbox="prev" aria-label="Previous image"><i data-lucide="ChevronLeft"></i></button>
          <button class="lightbox__btn" data-lightbox="next" aria-label="Next image"><i data-lucide="ChevronRight"></i></button>
          <button class="lightbox__btn" data-lightbox="close" aria-label="Close"><i data-lucide="X"></i></button>
        </div>
      </div>
      <div class="lightbox__img-wrap">
        <img src="${current.url}" alt="${escapeHtml(current.alt)}" />
      </div>`;
    refreshIcons();
  };

  render();

  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };

  const step = (d) => {
    index = (index + d + items.length) % items.length;
    render();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  };

  overlay.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lightbox]');
    if (!btn) return;
    if (btn.dataset.lightbox === 'close') close();
    if (btn.dataset.lightbox === 'next') step(1);
    if (btn.dataset.lightbox === 'prev') step(-1);
  });
  overlay.addEventListener('click', (e) => {
    if (e.target.classList.contains('lightbox__img-wrap')) close();
  });
  document.addEventListener('keydown', onKey);
  root.appendChild(overlay);
}

export function galleryGrid(images, opts = {}) {
  if (!images || !images.length) return '';
  const items = images.map((img, i) => {
    const url = img.url || img;
    const alt = (img.alt || opts.altText || 'Photo').replace(/"/g, '&quot;');
    return `<button class="gallery__item ${i === 0 && opts.featured ? 'gallery__item--featured' : ''}" data-gallery-index="${i}" aria-label="Open image ${i + 1}">
      <img src="${url}" alt="${alt}" loading="lazy" />
    </button>`;
  });
  return `<div class="gallery" data-gallery>${items.join('')}</div>`;
}

export function bindGallery(root) {
  root.querySelectorAll('[data-gallery]').forEach((gallery) => {
    const buttons = [...gallery.querySelectorAll('[data-gallery-index]')];
    const items = buttons.map((b) => {
      const img = b.querySelector('img');
      return { url: img.src, alt: img.alt };
    });
    buttons.forEach((btn, i) => {
      btn.onclick = () => galleryLightbox(items, i);
    });
  });
}