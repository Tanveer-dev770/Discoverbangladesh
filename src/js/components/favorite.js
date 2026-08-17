import { navigate } from '../router.js';
import { toggleFavorite } from '../api/favorites.js';
import { getState, isLoggedIn, refreshFavorites, toggleFavoriteLocal } from '../state.js';
import { toast } from './toast.js';
import { openModal } from './modal.js';
import { refreshIcons } from './icons.js';

export function showLoginPrompt() {
  const { el, close } = openModal({
    title: 'Save your favorite places',
    body: `
      <p class="text-muted">Create a free account or sign in to save destinations to your favorites and find them again later.</p>
      <div class="action-bar" style="margin-top:16px;">
        <a class="btn btn--primary" href="${'/'}login" data-login-cta>Sign in</a>
        <a class="btn btn--ghost" href="${'/'}register">Create account</a>
      </div>`,
  });
  el.querySelector('[data-login-cta]').addEventListener('click', () => {
    close();
  });
}

export async function handleFavoriteClick(placeId, btn) {
  if (!isLoggedIn()) {
    showLoginPrompt();
    return;
  }
  btn.disabled = true;
  try {
    const { added } = await toggleFavorite(placeId);
    toggleFavoriteLocal(placeId);
    btn.classList.toggle('is-fav', added);
    btn.setAttribute('aria-pressed', String(added));
    const label = btn.querySelector('span');
    if (label) {
      if (!label.dataset.original) label.dataset.original = label.textContent.trim();
      label.textContent = added ? 'Saved' : label.dataset.original;
    }
    toast(added ? 'Added to favorites' : 'Removed from favorites', 'success');
    refreshIcons();
  } catch (e) {
    console.error(e);
    toast('Could not update favorites. Please try again.', 'error');
  } finally {
    btn.disabled = false;
  }
}

export function bindFavoriteButtons(root = document) {
  root.querySelectorAll('[data-favorite]').forEach((btn) => {
    btn.onclick = () => handleFavoriteClick(btn.dataset.favorite, btn);
  });
}

export function bindGlobalFavoriteHandler() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-favorite]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    handleFavoriteClick(btn.dataset.favorite, btn);
  });
}