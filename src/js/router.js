import { href, config } from './config.js';

function stripBase(pathname) {
  const base = config.baseUrl.replace(/\/$/, '');
  if (base && pathname.startsWith(base)) return pathname.slice(base.length) || '/';
  return pathname || '/';
}

class Router {
  constructor() {
    this.routes = [];
    this.onChange = null;
    this.currentPath = '';
    this.inFlight = null;
  }

  register(pattern, handler) {
    this.routes.push({ pattern, handler });
  }

  match(path) {
    const clean = path.replace(/\/+/g, '/');
    for (const route of this.routes) {
      const params = route.pattern.exec(clean);
      if (params) {
        return { handler: route.handler, params: params.slice(1) };
      }
    }
    return null;
  }

  parseQuery(search) {
    const out = {};
    const params = new URLSearchParams(search || '');
    for (const [k, v] of params) out[k] = v;
    return out;
  }

  async resolve(options = {}) {
    // GitHub Pages SPA fallback: a stored redirect from public/404.html
    let routePath = stripBase(window.location.pathname);
    const stored = sessionStorage.getItem('bdw:redirect');
    if (stored && (routePath === '/' || routePath === '/index.html')) {
      sessionStorage.removeItem('bdw:redirect');
      const cleanStored = stripBase(stored);
      const idx = cleanStored.indexOf('?');
      if (idx >= 0) {
        window.history.replaceState({}, '', config.baseUrl + cleanStored);
      } else {
        window.history.replaceState({}, '', config.baseUrl + cleanStored);
      }
      routePath = cleanStored.split('?')[0];
    } else if (routePath === '/index.html') {
      routePath = '/';
      window.history.replaceState({}, '', config.baseUrl);
    }

    const query = this.parseQuery(window.location.search);
    const matched = this.match(routePath);
    this.currentPath = routePath;

    const app = document.getElementById('app');

    if (!matched) {
      this.render(app, this.notFound(), { routePath, query });
      return;
    }

    const viewId = this.viewIdFor(routePath);
    if (this.inFlight) {
      const prev = this.inFlight;
      this.inFlight = null;
      prev.cancelled = true;
    }
    const token = { cancelled: false };
    this.inFlight = token;

    try {
      const result = await matched.handler(matched.params, query, token);
      if (token.cancelled) return;
      this.render(app, result, { routePath, query, viewId });
    } catch (err) {
      console.error('[router] render error', err);
      if (token.cancelled) return;
      this.render(app, this.errorState(err), { routePath, query });
    } finally {
      if (this.inFlight === token) this.inFlight = null;
    }
  }

  viewIdFor(routePath) {
    if (routePath.startsWith('/admin')) return 'admin';
    return 'public';
  }

  render(app, html, ctx) {
    if (typeof html === 'string') {
      app.innerHTML = html;
    } else if (html && html.el) {
      // Full view replacement (admin uses a shell with sidebar)
      app.innerHTML = '';
      app.appendChild(html.el);
    }
    document.dispatchEvent(new CustomEvent('app:rendered', { detail: ctx }));
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (this.onChange) this.onChange(ctx);
  }

  notFound() {
    return `
      <section class="state" style="min-height:60vh;display:grid;place-items:center;">
        <div>
          <div class="state__icon">🔍</div>
          <h1>Page not found</h1>
          <p>The page you are looking for does not exist or has been moved.</p>
          <a class="btn btn--primary" href="${href('/')}">Back to Home</a>
        </div>
      </section>`;
  }

  errorState(err) {
    return `
      <section class="state" style="min-height:60vh;display:grid;place-items:center;">
        <div>
          <div class="state__icon state__icon--error">⚠️</div>
          <h1>Something went wrong</h1>
          <p>${(err && err.message) || 'An unexpected error occurred. Please try again.'}</p>
          <a class="btn btn--primary" href="${href('/')}">Back to Home</a>
        </div>
      </section>`;
  }

  async navigate(path, { replace = false } = {}) {
    const target = href(path);
    if (window.location.pathname + window.location.search === target) {
      await this.resolve();
      return;
    }
    if (replace) {
      window.history.replaceState({}, '', target);
    } else {
      window.history.pushState({}, '', target);
    }
    await this.resolve();
  }

  start() {
    window.addEventListener('popstate', () => this.resolve());
    window.addEventListener('click', (e) => {
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (anchor.target === '_blank') return;
      if (anchor.hasAttribute('data-native')) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      this.navigate(url.pathname + url.search);
    });
    this.resolve();
  }
}

export const router = new Router();

export function navigate(path, opts) {
  return router.navigate(path, opts);
}