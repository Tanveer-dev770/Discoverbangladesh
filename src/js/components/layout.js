import { renderHeader } from './header.js';
import { renderFooter } from './footer.js';
import { getState } from '../state.js';

export function publicLayout(content, { settings = {} } = {}) {
  const state = getState();
  return `
    ${renderHeader(state)}
    <main id="main">
      ${!state.supabaseConfigured ? demoBanner() : ''}
      ${content}
    </main>
    ${renderFooter(Object.keys(settings).length ? settings : state.settings)}
    <button class="back-top" id="back-top" aria-label="Back to top"><i data-lucide="ArrowUp"></i></button>`;
}

function demoBanner() {
  return `
    <div class="demo-banner" role="status">
      <div>
        <strong>Demo mode</strong> — the site is running with sample data.
        Add your Supabase keys to <code>.env</code> to enable live content, accounts and the admin panel.
      </div>
      <a href="https://supabase.com" target="_blank" rel="noopener" data-native>Set up Supabase →</a>
    </div>`;
}

export function initBackToTop() {
  const btn = document.getElementById('back-top');
  if (!btn) return;
  const onScroll = () => {
    btn.classList.toggle('is-visible', window.scrollY > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}