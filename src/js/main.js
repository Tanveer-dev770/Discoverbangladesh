import '../css/index.css';
import { config } from './config.js';
import { initState, loadSettings, getState } from './state.js';
import { router, navigate } from './router.js';
import { refreshIcons } from './components/icons.js';
import { bindGlobalFavoriteHandler } from './components/favorite.js';
import { initHeader } from './components/header.js';
import { initBackToTop } from './components/layout.js';
import { toast } from './components/toast.js';
import { bindGallery } from './components/gallery.js';

function ensureRoots() {
  if (!document.getElementById('modal-root')) {
    const modal = document.createElement('div');
    modal.id = 'modal-root';
    document.body.appendChild(modal);
  }
  if (!document.getElementById('toast-root')) {
    const toastRoot = document.createElement('div');
    toastRoot.id = 'toast-root';
    document.body.appendChild(toastRoot);
  }
}

async function registerRoutes() {
  const [
    { homePage },
    { destinationsPage },
    { divisionPage },
    { districtsPage },
    { districtPage },
    { categoriesPage },
    { categoryPage },
    { placePage },
    { searchPage },
    { favoritesPage },
    { loginPage, registerPage, forgotPasswordPage },
    { profilePage },
    { notFoundPage },
  ] = await Promise.all([
    import('./pages/home.js'),
    import('./pages/destinations.js'),
    import('./pages/division.js'),
    import('./pages/districts.js'),
    import('./pages/district.js'),
    import('./pages/categories.js'),
    import('./pages/category.js'),
    import('./pages/place.js'),
    import('./pages/search.js'),
    import('./pages/favorites.js'),
    import('./pages/auth.js'),
    import('./pages/profile.js'),
    import('./pages/404.js'),
  ]);

  router.register(/^\/$/, () => homePage());
  router.register(/^\/destinations\/?$/, (p, q, t) => destinationsPage(p, q));
  router.register(/^\/destinations\/([a-z0-9-]+)\/?$/, (p, q, t) => divisionPage(p));
  router.register(/^\/districts\/?$/, (p, q) => districtsPage(p, q));
  router.register(/^\/districts\/([a-z0-9-]+)\/?$/, (p, q, t) => districtPage(p));
  router.register(/^\/categories\/?$/, () => categoriesPage());
  router.register(/^\/categories\/([a-z0-9-]+)\/?$/, (p, q, t) => categoryPage(p));
  router.register(/^\/places\/([a-z0-9-]+)\/?$/, (p, q, t) => placePage(p));
  router.register(/^\/search\/?$/, (p, q) => searchPage(p, q));
  router.register(/^\/favorites\/?$/, () => favoritesPage());
  router.register(/^\/login\/?$/, () => loginPage());
  router.register(/^\/register\/?$/, () => registerPage());
  router.register(/^\/forgot-password\/?$/, () => forgotPasswordPage());
  router.register(/^\/profile\/?$/, () => profilePage());
  router.register(/^\/guide\/?$/, () => import('./pages/guide.js').then((m) => m.guidePage()));
  router.register(/^\/admin(\/.*)?$/, (p, q, t) => import('./admin/bootstrap.js').then((m) => m.adminRoute(p, q, t)));
  router.register(/^\/404\/?$/, () => notFoundPage());
}

function onRendered() {
  refreshIcons();
  initHeader();
  initBackToTop();
  const main = document.getElementById('main');
  if (main) bindGallery(main);
}

function boot() {
  ensureRoots();

  const app = document.getElementById('app');
  const loading = document.querySelector('.app-loading');
  if (loading) loading.remove();

  document.addEventListener('app:rendered', onRendered);
  bindGlobalFavoriteHandler();

  // Newsletter subscribe demo
  document.addEventListener('submit', (e) => {
    if (e.target?.id === 'newsletter-form') {
      e.preventDefault();
      const input = e.target.querySelector('input');
      if (input?.value) {
        toast('Subscribed! We’ll send travel inspiration your way.', 'success');
        input.value = '';
      }
    }
  });

  // Admin shortcut: demo admin account
  // The admin panel is guarded; see src/js/admin/bootstrap.js.

  registerRoutes().then(() => {
    router.start();
  });
}

initState()
  .then(loadSettings)
  .catch((e) => {
    console.error('[boot] init failed', e);
  })
  .then(() => boot());

export { navigate, config, getState };