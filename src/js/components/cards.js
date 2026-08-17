import { href } from '../config.js';
import { escapeHtml, truncate } from '../utils.js';
import { placeholderImage } from '../placeholder.js';
import { isFavorite } from '../state.js';
import { normalizeIcon } from './icons.js';

export function placeImage(place, opts) {
  if (place?.cover_image) return place.cover_image;
  return placeholderImage(place?.name, place?.category_slug, opts);
}

export function coverImage(record, categorySlug) {
  if (record?.cover_image) return record.cover_image;
  return placeholderImage(record?.name, categorySlug, { width: 900, height: 675 });
}

export function placeCard(place, opts = {}) {
  const fav = isFavorite(place.id);
  const img = placeImage(place);
  return `
    <article class="place-card" data-place-id="${escapeHtml(place.id)}">
      <div class="place-card__media">
        <img src="${img}" alt="${escapeHtml(place.name)} — ${escapeHtml(place.district_name || '')}" loading="lazy" />
        ${place.category_name ? `<span class="badge place-card__badge">${escapeHtml(place.category_name)}</span>` : ''}
        <button class="place-card__favorite ${fav ? 'is-fav' : ''}" data-favorite="${escapeHtml(place.id)}" aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}" aria-pressed="${fav}">
          <i data-lucide="Heart"></i>
        </button>
      </div>
      <div class="place-card__body">
        <h3 class="place-card__title"><a href="${href(`/places/${place.slug}`)}">${escapeHtml(place.name)}</a></h3>
        <div class="place-card__loc">
          <i data-lucide="MapPin"></i>
          <span>${escapeHtml(place.district_name || '')}${place.division_name ? ' · ' + escapeHtml(place.division_name) : ''}</span>
        </div>
        <p class="place-card__desc">${escapeHtml(truncate(place.short_description || place.description, 130))}</p>
        <div class="place-card__foot">
          <div class="place-card__meta">
            ${place.featured ? '<span class="badge badge--accent">Featured</span>' : ''}
            ${place.estimated_budget ? `<span class="badge badge--sand">${escapeHtml(truncate(place.estimated_budget, 22))}</span>` : ''}
          </div>
          <a class="btn btn--primary btn--sm" href="${href(`/places/${place.slug}`)}">Explore <i data-lucide="ArrowRight"></i></a>
        </div>
      </div>
    </article>`;
}

export function divisionCard(division, count = 0) {
  const img = coverImage(division, 'nature');
  return `
    <a class="division-card" href="${href(`/destinations/${division.slug}`)}" aria-label="Explore ${escapeHtml(division.name)}">
      <img src="${img}" alt="${escapeHtml(division.name)} division" loading="lazy" />
      <div class="division-card__body">
        <div class="division-card__count">${count} destinations</div>
        <h3 class="division-card__name">${escapeHtml(division.name)}</h3>
        <span class="division-card__link">Explore <i data-lucide="ArrowRight"></i></span>
      </div>
    </a>`;
}

export function districtCard(district, count = 0) {
  const img = coverImage(district, 'nature');
  return `
    <article class="district-card">
      <a class="district-card__media" href="${href(`/districts/${district.slug}`)}">
        <img src="${img}" alt="${escapeHtml(district.name)} district" loading="lazy" />
      </a>
      <div class="district-card__body">
        <h3 class="district-card__name"><a href="${href(`/districts/${district.slug}`)}">${escapeHtml(district.name)}</a></h3>
        <div class="district-card__division">${escapeHtml(district.division_name || '')}</div>
        <span class="district-card__count">${count} destination${count === 1 ? '' : 's'}</span>
      </div>
    </article>`;
}

export function categoryCard(category, count = 0) {
  const img = coverImage(category, category.slug);
  return `
    <a class="category-card" href="${href(`/categories/${category.slug}`)}">
      <div class="category-card__media"><img src="${img}" alt="${escapeHtml(category.name)}" loading="lazy" /></div>
      <div class="category-card__icon"><i data-lucide="${normalizeIcon(category.icon)}"></i></div>
      <span class="category-card__name">${escapeHtml(category.name)}</span>
      <span class="category-card__count">${count} places</span>
    </a>`;
}

export function experienceTile({ title, subtitle, categorySlug, img, path }) {
  const src = img || placeholderImage(title, categorySlug, { width: 640, height: 800 });
  return `
    <a class="experience-tile" href="${path}" aria-label="Explore ${escapeHtml(title)}">
      <img src="${src}" alt="${escapeHtml(title)}" loading="lazy" />
      <div class="experience-tile__body">
        <h3>${escapeHtml(title)}</h3>
        ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}
      </div>
    </a>`;
}

export function guideCard({ title, text, categorySlug, path }) {
  return `
    <a class="guide-card" href="${path}">
      <div class="guide-card__media"><img src="${placeholderImage(title, categorySlug, { width: 640, height: 360 })}" alt="${escapeHtml(title)}" loading="lazy" /></div>
      <div class="guide-card__body">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(text || '')}</p>
      </div>
    </a>`;
}

export function compactPlaceCard(place) {
  const img = placeImage(place, { width: 400, height: 300 });
  return `
    <a class="card-compact" href="${href(`/places/${place.slug}`)}">
      <div class="card-compact__media"><img src="${img}" alt="${escapeHtml(place.name)}" loading="lazy" /></div>
      <div class="card-compact__body">
        <div class="card-compact__title">${escapeHtml(place.name)}</div>
        <div class="card-compact__meta">${escapeHtml(place.district_name || '')} · ${escapeHtml(place.category_name || '')}</div>
      </div>
    </a>`;
}