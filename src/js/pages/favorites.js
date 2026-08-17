import { publicLayout } from '../components/layout.js';
import { crumb, pageHero } from './shared.js';
import { placeCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { favoritePlaces } from '../api/favorites.js';
import { getState, isLoggedIn } from '../state.js';
import { href } from '../config.js';
import { setMeta } from '../seo.js';

export async function favoritesPage() {
  setMeta({
    title: 'My Favorite Places',
    description: 'Your saved destinations in Bangladesh.',
    routePath: '/favorites',
  });

  if (!isLoggedIn()) {
    return publicLayout(`
      ${pageHero({ title: 'My Favorites', lead: 'Places you love, saved in one place.', crumb: crumb([{ label: 'Favorites' }]) })}
      <section class="container">
        <div class="state">
          <div class="state__icon"><i data-lucide="Heart"></i></div>
          <h3>Sign in to see your favorites</h3>
          <p>Create a free account to save destinations and plan your journey.</p>
          <div class="action-bar" style="justify-content:center">
            <a class="btn btn--primary" href="${href('/login')}">Sign in</a>
            <a class="btn btn--ghost" href="${href('/register')}">Create account</a>
          </div>
        </div>
      </section>`);
  }

  const places = await favoritePlaces();
  const state = getState();

  let content = pageHero({
    title: 'My Favorites',
    lead: `${places.length} saved destination${places.length === 1 ? '' : 's'}. Start planning your next trip!`,
    crumb: crumb([{ label: 'Favorites' }]),
  });

  content += `<section class="container" style="padding-top:24px;">`;
  if (places.length) {
    content += `<div class="grid grid--places">${places.map((p) => placeCard(p)).join('')}</div>`;
  } else {
    content += `
      <div class="state">
        <div class="state__icon"><i data-lucide="Heart"></i></div>
        <h3>No favorites yet</h3>
        <p>Tap the heart on any destination to save it here for later.</p>
        <a class="btn btn--primary" href="${href('/destinations')}">Discover destinations</a>
      </div>`;
  }
  content += `</section>`;

  return publicLayout(content);
}

export function favoritesSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--places">${skeletonGrid(6)}</div></div>`);
}