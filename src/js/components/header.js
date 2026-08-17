import { href } from '../config.js';
import { escapeHtml, debounce } from '../utils.js';
import { refreshIcons } from './icons.js';
import { searchAll } from '../api/places.js';
import { navigate } from '../router.js';

function accountLabel(state) {
  if (state.profile?.role === 'admin') {
    return `<a class="header-account" href="${href('/admin')}" title="Admin panel">
      <span class="avatar-dot">${escapeHtml((state.profile.full_name || 'A')[0]?.toUpperCase() || 'A')}</span>
      <span class="account-label">Admin</span>
    </a>`;
  }
  if (state.user) {
    return `<a class="header-account" href="${href('/profile')}">
      <span class="avatar-dot">${escapeHtml((state.profile?.full_name || state.user.email?.[0] || 'U')[0]?.toUpperCase() || 'U')}</span>
      <span class="account-label">${escapeHtml((state.profile?.full_name || 'My Account').split(' ')[0])}</span>
    </a>`;
  }
  return `<a class="btn btn--outline-nav btn--sm btn--header-sm" href="${href('/login')}"><i data-lucide="LogIn"></i> Login</a>`;
}

export function renderHeader(state) {
  const favCount = state.favorites?.length || 0;
  return `
    <header class="site-header" id="site-header">
      <div class="container header-inner">
        <a class="brand" href="${href('/')}" aria-label="Discover Bangladesh home">
          <span class="brand__mark">ড</span>
          <span class="brand__name">Discover Bangladesh</span>
        </a>
        <nav class="main-nav" aria-label="Main navigation">
          <ul>
            <li><a href="${href('/destinations')}">Destinations</a></li>
            <li><a href="${href('/districts')}">Districts</a></li>
            <li><a href="${href('/categories')}">Experiences</a></li>
            <li><a href="${href('/destinations')}">Travel Guide</a></li>
          </ul>
        </nav>
        <div class="header-actions">
          <div class="header-search" id="header-search">
            <div class="header-search__input-wrap">
              <i data-lucide="Search"></i>
              <input class="input" type="search" id="header-search-input" placeholder="Search destinations..." aria-label="Search destinations" autocomplete="off" />
              ${'' /* clear button injected */}
            </div>
            <div class="header-search__dropdown hidden" id="header-search-dropdown"></div>
          </div>
          <a class="icon-btn" href="${href('/favorites')}" aria-label="Favorites" title="Favorites">
            <i data-lucide="Heart"></i>
            ${favCount > 0 ? `<span class="fav-badge">${favCount}</span>` : ''}
          </a>
          ${accountLabel(state)}
          <button class="menu-toggle" id="menu-toggle" aria-label="Open menu" aria-expanded="false">
            <i data-lucide="Menu"></i>
          </button>
        </div>
      </div>
    </header>

    <div class="mobile-panel" id="mobile-panel" aria-hidden="true">
      <div class="mobile-panel__top">
        <a class="brand" href="${href('/')}">
          <span class="brand__mark">ড</span>
          <span class="brand__name">Discover Bangladesh</span>
        </a>
        <button class="mobile-panel__close" id="mobile-panel-close" aria-label="Close menu"><i data-lucide="X"></i></button>
      </div>
      <div class="mobile-panel__body">
        <div class="mobile-panel__search">
          <i data-lucide="Search"></i>
          <input class="input" type="search" id="mobile-search-input" placeholder="Search destinations, districts..." aria-label="Search" />
        </div>
        <nav class="mobile-nav" aria-label="Mobile navigation">
          <a href="${href('/destinations')}">Destinations <i data-lucide="ChevronRight"></i></a>
          <a href="${href('/districts')}">Districts <i data-lucide="ChevronRight"></i></a>
          <a href="${href('/categories')}">Experiences <i data-lucide="ChevronRight"></i></a>
          <a href="${href('/favorites')}">Favorites <i data-lucide="ChevronRight"></i></a>
          ${state.user ? `<a href="${href('/profile')}">My Profile <i data-lucide="ChevronRight"></i></a>` : ''}
          ${state.profile?.role === 'admin' ? `<a href="${href('/admin')}">Admin Panel <i data-lucide="ChevronRight"></i></a>` : ''}
        </nav>
        <div class="mobile-panel__actions">
          ${state.user
            ? `<a class="btn btn--ghost" href="${href('/profile')}">My Account</a>`
            : `<a class="btn btn--primary" href="${href('/login')}">Login</a><a class="btn btn--ghost" href="${href('/register')}">Sign Up</a>`}
        </div>
      </div>
    </div>`;
}

export function initHeader() {
  const menuToggle = document.getElementById('menu-toggle');
  const panel = document.getElementById('mobile-panel');
  const closeBtn = document.getElementById('mobile-panel-close');

  const open = () => {
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    menuToggle?.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    menuToggle?.setAttribute('aria-expanded', 'false');
  };

  menuToggle?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  panel?.addEventListener('click', (e) => {
    if (e.target === panel) close();
  });

  const input = document.getElementById('header-search-input');
  const dropdown = document.getElementById('header-search-dropdown');
  if (!input || !dropdown) return;

  const renderSuggestions = (results) => {
    let html = '';
    if (results.places?.length) {
      html += `<div class="search-suggest__group"><span class="search-suggest__label">Places</span>`;
      for (const p of results.places) {
        html += `<a class="search-suggest__item" href="${href(`/places/${p.slug}`)}"><i data-lucide="MapPin"></i><span><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.district_name || '')} · ${escapeHtml(p.division_name || '')}</small></span></a>`;
      }
      html += `</div>`;
    }
    if (results.districts?.length) {
      html += `<div class="search-suggest__group"><span class="search-suggest__label">Districts</span>`;
      for (const d of results.districts) {
        html += `<a class="search-suggest__item" href="${href(`/districts/${d.slug}`)}"><i data-lucide="Layers"></i><span><strong>${escapeHtml(d.name)}</strong><small>${escapeHtml(d.division_name || '')}</small></span></a>`;
      }
      html += `</div>`;
    }
    if (results.divisions?.length) {
      html += `<div class="search-suggest__group"><span class="search-suggest__label">Divisions</span>`;
      for (const d of results.divisions) {
        html += `<a class="search-suggest__item" href="${href(`/destinations/${d.slug}`)}"><i data-lucide="Compass"></i><span><strong>${escapeHtml(d.name)}</strong></span></a>`;
      }
      html += `</div>`;
    }
    if (results.categories?.length) {
      html += `<div class="search-suggest__group"><span class="search-suggest__label">Experiences</span>`;
      for (const c of results.categories) {
        html += `<a class="search-suggest__item" href="${href(`/categories/${c.slug}`)}"><i data-lucide="Tag"></i><span><strong>${escapeHtml(c.name)}</strong></span></a>`;
      }
      html += `</div>`;
    }
    if (!html) {
      html = `<div class="search-suggest__group"><span class="search-suggest__label">No matches</span><a class="search-suggest__item" href="${href(`/search?q=${encodeURIComponent(input.value)}`)}"><span><strong>Search all for "${escapeHtml(input.value)}"</strong></span></a></div>`;
    } else {
      html += `<div class="search-suggest__group"><a class="search-suggest__item" href="${href(`/search?q=${encodeURIComponent(input.value)}`)}"><i data-lucide="Search"></i><span><strong>See all results</strong></span></a></div>`;
    }
    dropdown.innerHTML = html;
    dropdown.classList.remove('hidden');
    refreshIcons();
  };

  const runSearch = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) {
      dropdown.classList.add('hidden');
      return;
    }
    try {
      const results = await searchAll(q, 4);
      renderSuggestions(results);
    } catch (e) {
      console.error(e);
      dropdown.classList.add('hidden');
    }
  }, 280);

  input.addEventListener('input', runSearch);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      dropdown.classList.add('hidden');
      navigate(`/search?q=${encodeURIComponent(input.value.trim())}`);
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#header-search')) dropdown.classList.add('hidden');
  });

  const mobileInput = document.getElementById('mobile-search-input');
  mobileInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && mobileInput.value.trim()) {
      close();
      navigate(`/search?q=${encodeURIComponent(mobileInput.value.trim())}`);
    }
  });
}