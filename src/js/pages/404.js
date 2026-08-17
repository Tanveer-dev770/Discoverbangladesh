import { publicLayout } from '../components/layout.js';
import { href } from '../config.js';
import { setMeta } from '../seo.js';

export function notFoundPage() {
  setMeta({ title: 'Page Not Found', description: 'This page does not exist.', routePath: '/404' });
  return publicLayout(`
    <div class="state" style="min-height:60vh;display:grid;place-items:center;">
      <div>
        <div class="state__icon state__icon--error"><i data-lucide="Compass"></i></div>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has been moved.</p>
        <div class="action-bar" style="justify-content:center">
          <a class="btn btn--primary" href="${href('/')}">Back to Home</a>
          <a class="btn btn--ghost" href="${href('/destinations')}">Browse destinations</a>
        </div>
      </div>
    </div>`);
}