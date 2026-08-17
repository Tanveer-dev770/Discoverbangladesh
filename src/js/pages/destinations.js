import { publicLayout } from '../components/layout.js';
import { pageHero, crumb, filtersBar, loadErrorBlock } from './shared.js';
import { placeCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { pagination } from '../components/pagination.js';
import { listDivisions } from '../api/divisions.js';
import { listDistricts } from '../api/districts.js';
import { listCategories } from '../api/categories.js';
import { listPlaces } from '../api/places.js';
import { config } from '../config.js';
import { escapeHtml } from '../utils.js';

export async function destinationsPage(params, query) {
  const division = query.division || '';
  const district = query.district || '';
  const category = query.category || '';
  const featured = query.featured || '';
  const sort = query.sort || 'recommended';
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);

  const [divisions, districts, categories] = await Promise.all([
    listDivisions(),
    listDistricts({}),
    listCategories(),
  ]);

  const filters = {};
  if (division) filters.divisionSlug = division;
  if (district) filters.districtSlug = district;
  if (category) filters.categorySlug = category;
  if (featured === 'true') filters.featured = true;

  const result = await listPlaces({ ...filters, sort, page, pageSize: config.pageSize });

  const title = division || district || category
    ? `${[division, district, category].filter(Boolean).map(cap).join(' · ')} — Destinations`
    : 'All Destinations';
  const lead = division
    ? `Destinations in ${cap(division)} division`
    : district
      ? `Destinations in ${cap(district)} district`
      : category
        ? `${cap(category)} destinations across Bangladesh`
        : 'Every tourist spot, attraction and hidden gem in our collection.';

  let content = pageHero({
    title,
    lead,
    crumb: crumb([{ label: 'Destinations' }]),
    extra: `<span class="page-hero__count"><i data-lucide="MapPin"></i> ${result.count} destination${result.count === 1 ? '' : 's'}</span>`,
  });

  content += `<section class="container" style="padding-top:24px;">`;
  content += filtersBar({ divisions, districts, categories, current: { division, district, category, featured, sort }, onApplyPath: '/destinations' });

  if (result.data.length) {
    content += `<div class="grid grid--places">${result.data.map((p) => placeCard(p)).join('')}</div>`;
    const totalPages = Math.max(1, Math.ceil(result.count / config.pageSize));
    content += pagination({
      page,
      totalPages,
      basePath: '/destinations',
      query: { ...query, page: '' },
    });
  } else {
    content += `
      <div class="state">
        <div class="state__icon"><i data-lucide="SearchX"></i></div>
        <h3>No destinations found</h3>
        <p>Try removing some filters or searching for something else.</p>
        <a class="btn btn--primary" href="${'/destinations'}">Clear filters</a>
      </div>`;
  }
  content += `</section>`;

  return publicLayout(content);
}

function cap(str) {
  if (!str) return str;
  return str.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function destinationsSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--places">${skeletonGrid(6)}</div></div>`);
}

export { escapeHtml };