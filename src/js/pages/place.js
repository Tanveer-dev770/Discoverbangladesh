import { publicLayout } from '../components/layout.js';
import { crumb } from './shared.js';
import { placeCard, compactPlaceCard, placeImage } from '../components/cards.js';
import { placeholderImage } from '../placeholder.js';
import { skeletonGrid } from '../components/skeleton.js';
import { galleryGrid } from '../components/gallery.js';
import { getPlace, nearbyPlaces, relatedPlaces, incrementViews } from '../api/places.js';
import { listReviews, createReview, deleteReview } from '../api/reviews.js';
import { getState, isLoggedIn } from '../state.js';
import { setMeta, breadcrumbLd, placeLd, touristAttractionLd, setJsonLd } from '../seo.js';
import { href } from '../config.js';
import { escapeHtml } from '../utils.js';
import { toast } from '../components/toast.js';
import { openModal } from '../components/modal.js';
import { isFavorite, toggleFavoriteLocal } from '../state.js';
import { toggleFavorite } from '../api/favorites.js';
import { refreshIcons } from '../components/icons.js';
import { getSettings } from '../api/settings.js';

export async function placePage(params) {
  const slug = params[0];
  const state = getState();

  let place;
  try {
    place = await getPlace(slug);
  } catch (e) {
    console.error(e);
  }

  if (!place) {
    return publicLayout(`
      <div class="state" style="min-height:60vh">
        <div class="state__icon state__icon--error"><i data-lucide="MapX"></i></div>
        <h3>Place not found</h3>
        <p>We couldn't find "${escapeHtml(slug)}". It may have been unpublished.</p>
        <a class="btn btn--primary" href="${href('/destinations')}">Browse destinations</a>
      </div>`);
  }

  incrementViews(slug).catch(() => {});

  const [nearby, related, reviews, settings] = await Promise.all([
    nearbyPlaces(place, 4),
    relatedPlaces(place, 4),
    listReviews({ placeId: place.id }),
    getSettings().catch(() => state.settings),
  ]);

  const metaImg = placeImage(place);
  setMeta({
    title: `${place.name} — Travel Guide`,
    description: place.short_description || place.description,
    routePath: `/places/${place.slug}`,
    image: metaImg,
  });
  setJsonLd(placeLd(place, { image: metaImg }));
  setJsonLd(touristAttractionLd(place, { image: metaImg }));

  const fav = isFavorite(place.id);
  const isFav = (id) => isFavorite(id);

  const breadcrumb = crumb([
    { label: 'Destinations', url: '/destinations' },
    ...(place.division_name ? [{ label: place.division_name, url: `/destinations/${place.division_slug}` }] : []),
    ...(place.district_name ? [{ label: place.district_name, url: `/districts/${place.district_slug}` }] : []),
    { label: place.name },
  ]);

  const content = `
    <div class="place-hero">
      <div class="place-hero__img" style="background-image:url('${metaImg}')"></div>
      <div class="place-hero__overlay"></div>
      <div class="container place-hero__content">
        ${breadcrumb}
        <div class="place-hero__badges">
          ${place.featured ? '<span class="badge badge--accent">Featured</span>' : ''}
          ${place.category_name ? `<a class="badge" href="${href(`/categories/${place.category_slug}`)}">${escapeHtml(place.category_name)}</a>` : ''}
          ${place.district_name ? `<a class="badge" href="${href(`/districts/${place.district_slug}`)}"><i data-lucide="MapPin"></i> ${escapeHtml(place.district_name)}</a>` : ''}
        </div>
        <h1>${escapeHtml(place.name)}</h1>
        ${place.bn_name ? `<p class="place-hero__bn">${escapeHtml(place.bn_name)}</p>` : ''}
        <p class="place-hero__lead">${escapeHtml(place.short_description || place.description)}</p>
        <div class="place-hero__actions">
          <button class="btn btn--primary" data-favorite="${escapeHtml(place.id)}">
            <i data-lucide="${fav ? 'Heart' : 'Heart'}"></i>
            <span>${fav ? 'Saved to favorites' : 'Save to favorites'}</span>
          </button>
          <button class="btn btn--surface" data-share><i data-lucide="Share2"></i> Share</button>
        </div>
      </div>
    </div>

    ${galleryFor(place).length ? `
      <section class="container place-gallery">
        <h2 class="place-section__title">Photos of ${escapeHtml(place.name)}</h2>
        ${galleryGrid(galleryFor(place), { altText: place.name })}
      </section>` : ''}

    <section class="container place-body">
      <div class="place-layout">
        <div class="place-main">
          <div class="place-facts">
            ${factItem('CalendarDays', 'Best time', place.best_time_to_visit)}
            ${factItem('Clock', 'Duration', place.recommended_duration)}
            ${factItem('Wallet', 'Budget', place.estimated_budget)}
            ${factItem('Ticket', 'Entry fee', place.entry_fee)}
            ${factItem('Sun', 'Opening hours', place.opening_hours)}
            ${place.address ? factItem('MapPin', 'Location', place.address) : ''}
          </div>

          <h2 class="place-section__title">About <span>${escapeHtml(place.name)}</span></h2>
          <div class="prose">${paragraphs(place.description)}</div>

          ${place.things_to_do && place.things_to_do.length ? `
            <h2 class="place-section__title">Things to Do</h2>
            <ul class="todo-list">
              ${place.things_to_do.map((t, i) => `<li><i data-lucide="${i % 2 ? 'Star' : 'Sparkles'}"></i><span>${escapeHtml(t)}</span></li>`).join('')}
            </ul>` : ''}

          ${place.transportation ? `
            <h2 class="place-section__title">How to Get There</h2>
            <div class="transport-grid">
              ${Object.entries(place.transportation).map(([mode, text]) => `
                <div class="transport-item">
                  <div class="transport-item__icon"><i data-lucide="${transportIcon(mode)}"></i></div>
                  <div class="transport-item__body">
                    <strong>${escapeHtml(cap(mode))}</strong>
                    <p>${escapeHtml(text)}</p>
                  </div>
                </div>`).join('')}
            </div>` : ''}

          ${place.travel_tips ? `
            <h2 class="place-section__title">Travel Tips</h2>
            <div class="tip-box"><i data-lucide="Lightbulb"></i><p>${escapeHtml(place.travel_tips)}</p></div>` : ''}

          ${place.safety_information ? `
            <h2 class="place-section__title">Safety</h2>
            <div class="tip-box tip-box--warn"><i data-lucide="ShieldCheck"></i><p>${escapeHtml(place.safety_information)}</p></div>` : ''}

          ${place.accessibility ? `
            <h2 class="place-section__title">Accessibility</h2>
            <div class="tip-box tip-box--ok"><i data-lucide="Accessibility"></i><p>${escapeHtml(place.accessibility)}</p></div>` : ''}

          ${place.accommodation_info ? `
            <h2 class="place-section__title">Where to Stay</h2>
            <div class="tip-box"><i data-lucide="BedDouble"></i><p>${escapeHtml(place.accommodation_info)}</p></div>` : ''}

          ${place.food_info ? `
            <h2 class="place-section__title">Where to Eat</h2>
            <div class="tip-box"><i data-lucide="Utensils"></i><p>${escapeHtml(place.food_info)}</p></div>` : ''}
        </div>

        <aside class="place-aside">
          <div class="place-card-side">
            ${place.latitude && place.longitude ? `
              <div class="place-map" id="place-map" data-lat="${place.latitude}" data-lng="${place.longitude}" data-name="${escapeHtml(place.name)}">
                <div class="place-map__placeholder"><i data-lucide="Map"></i> Loading map…</div>
              </div>` : ''}
            <ul class="place-meta">
              <li><i data-lucide="MapPin"></i><span><strong>${escapeHtml(place.district_name || '')}</strong>${place.division_name ? `, ${escapeHtml(place.division_name)}` : ''}</span></li>
              ${place.estimated_budget ? `<li><i data-lucide="Wallet"></i><span>${escapeHtml(place.estimated_budget)}</span></li>` : ''}
              <li><i data-lucide="CalendarDays"></i><span>${escapeHtml(place.best_time_to_visit || 'All year round')}</span></li>
              ${place.views ? `<li><i data-lucide="Eye"></i><span>${escapeHtml(place.views.toLocaleString())} travellers viewed</span></li>` : ''}
            </ul>
            <button class="btn btn--primary btn--block" data-favorite="${escapeHtml(place.id)}"><i data-lucide="Heart"></i><span>${fav ? 'Saved' : 'Save this place'}</span></button>
            <button class="btn btn--ghost btn--block" data-share><i data-lucide="Share2"></i> Share</button>
          </div>
        </aside>
      </div>

      <div class="reviews" id="reviews">
        <h2 class="place-section__title">Traveller Reviews <span>(${reviews.length})</span></h2>
        <div class="reviews__new">
          ${isLoggedIn()
            ? `<form class="review-form" id="review-form">
                <div class="review-form__row">
                  <input class="input" id="review-title" type="text" placeholder="Review title" maxlength="120" required />
                  <select class="select" id="review-rating" required>
                    <option value="">Rate…</option>
                    <option value="5">★★★★★ Excellent</option>
                    <option value="4">★★★★ Great</option>
                    <option value="3">★★★ Good</option>
                    <option value="2">★★ Okay</option>
                    <option value="1">★ Poor</option>
                  </select>
                </div>
                <textarea class="textarea" id="review-body" placeholder="Share your experience…" rows="4" required></textarea>
                <div class="review-form__actions"><button class="btn btn--primary" type="submit">Post review</button></div>
              </form>`
            : `<div class="review-login"><p>Have you been here? <a href="${href('/login')}">Sign in</a> to share your experience.</p></div>`}
        </div>
        <div class="reviews__list" id="reviews-list">
          ${reviews.length ? reviews.map((r) => reviewCard(r, state)).join('') : `<p class="text-muted">No reviews yet — be the first to share.</p>`}
        </div>
      </div>
    </section>

    ${nearby.length ? `
      <section class="home-section home-section--alt"><div class="container">
        <h2 class="place-section__title">Nearby Places</h2>
        <div class="grid grid--places">${nearby.map((p) => placeCard(p)).join('')}</div>
      </div></section>` : ''}

    ${related.length ? `
      <section class="home-section"><div class="container">
        <h2 class="place-section__title">You Might Also Like</h2>
        <div class="grid grid--places">${related.map((p) => placeCard(p)).join('')}</div>
      </div></section>` : ''}
  `;

  setTimeout(() => bindPlace(place), 0);
  return publicLayout(content, { settings });
}

function factItem(icon, label, value) {
  return `
    <div class="place-fact">
      <div class="place-fact__icon"><i data-lucide="${icon}"></i></div>
      <div class="place-fact__body"><span>${label}</span><p>${escapeHtml(value || '—')}</p></div>
    </div>`;
}

function transportIcon(mode) {
  return {
    bus: 'Bus',
    train: 'Train',
    air: 'Plane',
    boat: 'Ship',
    local: 'Car',
  }[mode] || 'Car';
}

function cap(s) {
  if (!s) return '';
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// Real galleries are added by admins in Supabase. In demo/seed mode most places
// have none, so we lead with the cover photo and synthesize a few on-brand
// placeholder images to fill out the grid.
function galleryFor(place) {
  if (place.gallery && place.gallery.length) return place.gallery;
  if (!place.name) return [];
  const variants = ['', 'sunset', 'water', 'trail'].map((v) =>
    placeholderImage(v ? `${place.name} ${v}` : place.name, place.category_slug, { width: 900, height: 675 })
  );
  if (place.cover_image) variants[0] = place.cover_image;
  return variants;
}

function paragraphs(text) {
  if (!text) return '<p class="text-muted">No description yet.</p>';
  return text.split(/\n+/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
}

function reviewCard(r, state) {
  const initials = (r.full_name || 'Traveler').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const own = state.user && (r.user_id === state.user.id);
  return `
    <article class="review" data-review-id="${escapeHtml(r.id)}">
      <div class="review__avatar">${escapeHtml(initials)}</div>
      <div class="review__body">
        <div class="review__head">
          <div>
            <strong>${escapeHtml(r.full_name || 'Traveler')}</strong>
            <div class="review__stars">${stars(r.rating)}</div>
          </div>
          <time>${formatDate(r.created_at)}</time>
        </div>
        ${r.title ? `<h4>${escapeHtml(r.title)}</h4>` : ''}
        ${r.body ? `<p>${escapeHtml(r.body)}</p>` : ''}
        ${own ? `<button class="review__delete" data-delete-review="${escapeHtml(r.id)}" aria-label="Delete review"><i data-lucide="Trash2"></i></button>` : ''}
      </div>
    </article>`;
}

function stars(rating) {
  const full = Math.max(0, Math.min(5, Number(rating) || 0));
  return '<span aria-hidden="true">' + '★'.repeat(full) + '☆'.repeat(5 - full) + '</span>';
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function bindPlace(place) {
  initMap(place);
  bindShare(place);
  bindReviewForm(place);
  bindReviewDelete();
  refreshIcons();
}

async function initMap(place) {
  const el = document.getElementById('place-map');
  if (!el) return;
  try {
    const { initMap } = await import('../components/map.js');
    initMap(el, {
      center: [place.latitude, place.longitude],
      zoom: 12,
      clickable: true,
      onClick: () => {
        const url = `https://www.google.com/maps?q=${place.latitude},${place.longitude}`;
        window.open(url, '_blank', 'noopener');
      },
    });
    el.classList.add('has-map');
    el.querySelector('.place-map__placeholder')?.remove();
  } catch (e) {
    console.error(e);
  }
}

function bindShare(place) {
  document.querySelectorAll('[data-share]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = location.href;
      const title = `Check out ${place.name} on Discover Bangladesh`;
      if (navigator.share) {
        navigator.share({ title, text: place.short_description || '', url }).catch(() => {});
      } else {
        navigator.clipboard?.writeText(url).then(() => toast('Link copied to clipboard', 'success')).catch(() => openShareModal(place, url));
      }
    });
  });
}

function openShareModal(place, url) {
  openModal({
    title: 'Share this place',
    body: `
      <p class="text-muted">Copy the link or share on social.</p>
      <div class="share-row">
        <a class="btn btn--ghost" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}"><i data-lucide="Facebook"></i> Facebook</a>
        <a class="btn btn--ghost" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out ${place.name} on Discover Bangladesh`)}&url=${encodeURIComponent(url)}"><i data-lucide="Twitter"></i> X</a>
        <a class="btn btn--ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${place.name} — ${url}`)}"><i data-lucide="MessageCircle"></i> WhatsApp</a>
      </div>
      <div class="share-copy">
        <input class="input" readonly value="${escapeHtml(url)}" />
        <button class="btn btn--primary" data-copy-link>Copy</button>
      </div>`,
    onClose: undefined,
  });
  document.querySelector('[data-copy-link]')?.addEventListener('click', (e) => {
    e.target.closest('.share-copy').querySelector('input').select();
    navigator.clipboard?.writeText(url).then(() => toast('Copied!', 'success'));
  });
}

function bindReviewForm(place) {
  const form = document.getElementById('review-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('review-title').value.trim();
    const rating = Number(document.getElementById('review-rating').value);
    const body = document.getElementById('review-body').value.trim();
    if (!rating || !body) {
      toast('Please add a rating and some text.', 'error');
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await createReview({ place_id: place.id, rating, title, body });
      toast('Review posted. Thank you!', 'success');
      const list = document.getElementById('reviews-list');
      if (list) {
        list.innerHTML = `<p class="text-muted">Your review has been posted. Refresh to see it.</p>`;
      }
      form.reset();
    } catch (err) {
      console.error(err);
      toast(err.message || 'Could not post your review.', 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

function bindReviewDelete() {
  document.querySelectorAll('[data-delete-review]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deleteReview;
      const { confirmDialog } = await import('../components/modal.js');
      const ok = await confirmDialog({ title: 'Delete review?', message: 'This action cannot be undone.', confirmText: 'Delete' });
      if (!ok) return;
      try {
        await deleteReview(id);
        toast('Review deleted', 'success');
        btn.closest('.review').remove();
      } catch (err) {
        toast('Could not delete review.', 'error');
      }
    });
  });
}

export function placeSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container place-body">
      <div class="grid grid--places">${skeletonGrid(3)}</div>
    </div>`);
}