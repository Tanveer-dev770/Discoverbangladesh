import { getState, isAdmin, isLoggedIn } from '../state.js';
import { href, config } from '../config.js';
import { refreshIcons } from '../components/icons.js';
import { toast } from '../components/toast.js';

const SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', path: '/admin' },
  { key: 'places', label: 'Destinations', icon: 'MapPin', path: '/admin/places' },
  { key: 'place-form', label: 'New Place', icon: 'PlusCircle', path: '/admin/places/new' },
  { key: 'divisions', label: 'Divisions', icon: 'Layers', path: '/admin/divisions' },
  { key: 'districts', label: 'Districts', icon: 'Grid2X2', path: '/admin/districts' },
  { key: 'categories', label: 'Experiences', icon: 'Tags', path: '/admin/categories' },
  { key: 'users', label: 'Users', icon: 'Users', path: '/admin/users' },
  { key: 'reviews', label: 'Reviews', icon: 'Star', path: '/admin/reviews' },
  { key: 'media', label: 'Media', icon: 'Image', path: '/admin/media' },
  { key: 'settings', label: 'Settings', icon: 'Settings', path: '/admin/settings' },
];

export async function adminRoute(params, query, token) {
  const state = getState();

  if (!isLoggedIn()) {
    return `
      <div class="admin-login-screen">
        <div class="auth__card" style="max-width:420px;margin:auto;">
          <div class="auth__head">
            <span class="brand__mark">ড</span>
            <h1>Sign in required</h1>
            <p class="text-muted">You must be signed in to access the admin panel.</p>
          </div>
          <div class="action-bar" style="justify-content:center;">
            <a class="btn btn--primary" href="${href('/login')}">Sign in</a>
            <a class="btn btn--ghost" href="${href('/')}">Back to site</a>
          </div>
        </div>
      </div>`;
  }
  if (!isAdmin()) {
    return `
      <div class="admin-login-screen">
        <div class="auth__card" style="max-width:420px;margin:auto;">
          <div class="auth__head">
            <span class="brand__mark">ড</span>
            <h1>Admin access</h1>
            <p class="text-muted">This area is restricted to administrators.</p>
          </div>
          <p class="text-muted">Your account (${escapeAttr(state.user?.email || '')}) does not have admin privileges. If you believe this is an error, ask an administrator to promote your account, or set your profile role to <code>admin</code> in Supabase.</p>
          <div class="action-bar" style="justify-content:center;margin-top:16px;">
            <a class="btn btn--primary" href="${href('/profile')}">Back to profile</a>
          </div>
        </div>
      </div>`;
  }

  // Determine section from path
  const path = '/' + (params[0] || '').replace(/^\/+/, '');
  let sectionKey = 'dashboard';
  if (path.startsWith('/places/new')) sectionKey = 'place-form';
  else if (path.startsWith('/places/')) sectionKey = 'place-edit';
  else if (path.startsWith('/places')) sectionKey = 'places';
  else if (path.startsWith('/divisions')) sectionKey = 'divisions';
  else if (path.startsWith('/districts')) sectionKey = 'districts';
  else if (path.startsWith('/categories')) sectionKey = 'categories';
  else if (path.startsWith('/users')) sectionKey = 'users';
  else if (path.startsWith('/reviews')) sectionKey = 'reviews';
  else if (path.startsWith('/media')) sectionKey = 'media';
  else if (path.startsWith('/settings')) sectionKey = 'settings';

  const editId = sectionKey === 'place-edit' ? path.split('/')[2] : null;

  const section = SECTIONS.find((s) => s.key === (sectionKey === 'place-edit' ? 'place-form' : sectionKey)) || SECTIONS[0];
  const el = renderShell(activeKey(sectionKey), section.label, state);

  // Attach the shell to the DOM before sections render so they can safely use
  // document.getElementById while building their content.
  document.getElementById('app').appendChild(el);
  const cleanup = () => el.remove();

  const main = el.querySelector('.admin-content');

  let modulePromise;
  switch (sectionKey) {
    case 'places': modulePromise = import('./sections/places.js').then((m) => m.placesSection(main)); break;
    case 'place-form': modulePromise = import('./sections/place-form.js').then((m) => m.placeFormSection(main)); break;
    case 'place-edit': modulePromise = import('./sections/place-form.js').then((m) => m.placeFormSection(main, editId)); break;
    case 'divisions': modulePromise = import('./sections/divisions.js').then((m) => m.divisionsSection(main)); break;
    case 'districts': modulePromise = import('./sections/districts.js').then((m) => m.districtsSection(main)); break;
    case 'categories': modulePromise = import('./sections/categories.js').then((m) => m.categoriesSection(main)); break;
    case 'users': modulePromise = import('./sections/users.js').then((m) => m.usersSection(main)); break;
    case 'reviews': modulePromise = import('./sections/reviews.js').then((m) => m.reviewsSection(main)); break;
    case 'media': modulePromise = import('./sections/media.js').then((m) => m.mediaSection(main)); break;
    case 'settings': modulePromise = import('./sections/settings.js').then((m) => m.settingsSection(main)); break;
    default: modulePromise = import('./sections/dashboard.js').then((m) => m.dashboardSection(main));
  }

  if (token?.cancelled) {
    cleanup();
    return { el };
  }
  await modulePromise.catch((err) => {
    console.error('[admin] section error', err);
    main.innerHTML = errorBox('Failed to load section', err.message);
  });

  return { el };
}

function activeKey(sectionKey) {
  if (sectionKey === 'place-edit') return 'place-form';
  return sectionKey;
}

function renderShell(active, title, state) {
  const el = document.createElement('div');
  el.className = 'admin-shell';

  const initials = (state.profile?.full_name || state.user?.email || 'A')[0]?.toUpperCase() || 'A';

  el.innerHTML = `
    <aside class="admin-sidebar" id="admin-sidebar">
      <a class="admin-sidebar__brand" href="${href('/')}">
        <span class="brand__mark">ড</span>
        <span><strong>Discover BD</strong><small>Admin panel</small></span>
      </a>
      <nav class="admin-nav">
        ${SECTIONS.map((s) => `
          <a class="admin-nav__item ${s.key === active ? 'is-active' : ''}" href="${href(s.path)}">
            <i data-lucide="${s.icon}"></i><span>${s.label}</span>
          </a>`).join('')}
      </nav>
      <div class="admin-sidebar__foot">
        <div class="admin-user">
          <span class="avatar-dot">${escapeAttr(initials)}</span>
          <div><strong>${escapeAttr(state.profile?.full_name || state.user?.email || 'Admin')}</strong><small>Administrator</small></div>
        </div>
      </div>
    </aside>
    <div class="admin-main">
      <header class="admin-topbar">
        <button class="admin-topbar__menu" id="admin-menu-toggle" aria-label="Toggle menu"><i data-lucide="Menu"></i></button>
        <h1>${escapeAttr(title)}</h1>
        <div class="admin-topbar__right">
          <a class="btn btn--ghost btn--sm" href="${href('/')}"><i data-lucide="Compass"></i> View site</a>
        </div>
      </header>
      <div class="admin-content"></div>
    </div>
  `;

  setTimeout(() => {
    const sidebar = el.querySelector('#admin-sidebar');
    const toggle = el.querySelector('#admin-menu-toggle');
    const closeOnOutside = (e) => {
      if (sidebar.classList.contains('is-open') && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('is-open');
        document.removeEventListener('click', closeOnOutside);
      }
    };
    toggle?.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('is-open');
      if (sidebar.classList.contains('is-open')) document.addEventListener('click', closeOnOutside);
    });
  }, 0);

  return el;
}

function escapeAttr(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function errorBox(title, message) {
  return `
    <div class="state">
      <div class="state__icon state__icon--error"><i data-lucide="AlertTriangle"></i></div>
      <h3>${title}</h3>
      <p>${message || ''}</p>
    </div>`;
}

export function emptyBox(message) {
  return `<div class="admin-empty"><i data-lucide="Inbox"></i><p>${message || 'Nothing here yet.'}</p></div>`;
}

export { SECTIONS };