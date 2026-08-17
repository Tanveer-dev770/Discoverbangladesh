import { href } from '../config.js';
import { escapeHtml } from '../utils.js';

export function renderFooter(settings = {}) {
  const social = settings.social || {};
  const year = new Date().getFullYear();
  const socialLinks = [
    social.facebook && { href: social.facebook, icon: 'Facebook', label: 'Facebook' },
    social.instagram && { href: social.instagram, icon: 'Instagram', label: 'Instagram' },
    social.twitter && { href: social.twitter, icon: 'Twitter', label: 'Twitter' },
    social.youtube && { href: social.youtube, icon: 'Youtube', label: 'YouTube' },
  ].filter(Boolean);

  return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <span class="footer-brand"><span class="brand__mark">ড</span> ${escapeHtml(settings.site_name || 'Discover Bangladesh')}</span>
            <p style="font-size:.9rem;color:#a9c4b6;max-width:340px;">${escapeHtml(settings.footer_text || '')}</p>
            ${socialLinks.length ? `<div class="footer-social">${socialLinks.map((s) => `<a href="${escapeHtml(s.href)}" target="_blank" rel="noopener" aria-label="${s.label}"><i data-lucide="${s.icon}"></i></a>`).join('')}</div>` : ''}
          </div>
          <div class="footer-col">
            <h3>Explore</h3>
            <ul>
              <li><a href="${href('/destinations')}">All Destinations</a></li>
              <li><a href="${href('/districts')}">Districts</a></li>
              <li><a href="${href('/categories')}">Experiences</a></li>
              <li><a href="${href('/search?q=')}">Search</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h3>Popular</h3>
            <ul>
              <li><a href="${href('/places/cox-s-bazar-beach')}">Cox's Bazar Beach</a></li>
              <li><a href="${href('/places/sundarbans')}">Sundarbans</a></li>
              <li><a href="${href('/places/sajek-valley')}">Sajek Valley</a></li>
              <li><a href="${href('/places/saint-martins-island')}">St. Martin's Island</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h3>Account</h3>
            <ul>
              <li><a href="${href('/login')}">Sign in</a></li>
              <li><a href="${href('/register')}">Create account</a></li>
              <li><a href="${href('/favorites')}">My favorites</a></li>
              <li><a href="${href('/profile')}">My profile</a></li>
            </ul>
            ${settings.contact_email ? `<p style="margin-top:12px;font-size:.85rem;color:#a9c4b6;"><i data-lucide="Mail" style="width:14px;height:14px;vertical-align:-2px;"></i> ${escapeHtml(settings.contact_email)}</p>` : ''}
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${year} ${escapeHtml(settings.site_name || 'Discover Bangladesh')}. Made with love in Bangladesh 🇧🇩</span>
          <span>8 divisions · 64 districts · countless journeys</span>
        </div>
      </div>
    </footer>`;
}