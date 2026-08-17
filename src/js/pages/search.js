import { publicLayout } from '../components/layout.js';
import { crumb, pageHero } from './shared.js';
import { placeCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { pagination } from '../components/pagination.js';
import { listPlaces, searchAll } from '../api/places.js';
import { config, href } from '../config.js';
import { escapeHtml } from '../utils.js';
import { setMeta } from '../seo.js';

export async function searchPage(params, query) {
  const q = (query.q || '').trim();
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);

  setMeta({
    title: q ? `Search results for "${q}"` : 'Search',
    description: q ? `Destinations matching "${q}" in Bangladesh.` : 'Search destinations in Bangladesh.',
    routePath: `/search?q=${encodeURIComponent(q)}`,
  });

  if (!q) {
    return publicLayout(`
      ${pageHero({ title: 'Search Bangladesh', lead: 'Find destinations, districts, cities and experiences.', crumb: crumb([{ label: 'Search' }]) })}
      <section class="container">
        <div class="state">
          <div class="state__icon"><i data-lucide="Search"></i></div>
          <h3>Start your search</h3>
          <p>Type a place, district or experience to begin.</p>
          <div class="search-big">
            <form class="hero__search-row" action="${href('/search')}" method="get">
              <div class="input-wrap"><i data-lucide="Search"></i><input class="input" name="q" type="search" placeholder="e.g. Cox's Bazar, Sajek, tea gardens" /></div>
              <button class="btn btn--primary" type="submit">Search</button>
            </form>
          </div>
        </div>
      </section>`);
  }

  const results = await searchAll(q, 5);
  const placeResult = await listPlaces({ q, page, pageSize: config.pageSize });

  let content = pageHero({
    title: `Search: ${q}`,
    lead: `${placeResult.count} destination${placeResult.count === 1 ? '' : 's'} found for "${q}"`,
    crumb: crumb([{ label: 'Search' }]),
    extra: `<form class="page-search-inline" action="${href('/search')}" method="get"><div class="input-wrap"><i data-lucide="Search"></i><input class="input" name="q" type="search" value="${escapeHtml(q)}" placeholder="Search again…" /></div><button class="btn btn--primary" type="submit">Search</button></form>`,
  });

  content += `<section class="container" style="padding-top:24px;">`;

  // Quick matches from searchAll
  const quick = [];
  if (results.districts?.length) quick.push({ label: 'Districts', list: results.districts.map((d) => `<a class="chip" href="${href(`/districts/${d.slug}`)}"><i data-lucide="Layers"></i> ${escapeHtml(d.name)}</a>`).join('') });
  if (results.divisions?.length) quick.push({ label: 'Divisions', list: results.divisions.map((d) => `<a class="chip" href="${href(`/destinations/${d.slug}`)}"><i data-lucide="Compass"></i> ${escapeHtml(d.name)}</a>`).join('') });
  if (results.categories?.length) quick.push({ label: 'Experiences', list: results.categories.map((c) => `<a class="chip" href="${href(`/categories/${c.slug}`)}"><i data-lucide="Tag"></i> ${escapeHtml(c.name)}</a>`).join('') });
  if (quick.length) {
    content += `<div class="quick-results">${quick.map((g) => `<div class="quick-results__group"><strong>${g.label}</strong><div>${g.list}</div></div>`).join('')}</div>`;
  }

  if (placeResult.data.length) {
    content += `<div class="grid grid--places">${placeResult.data.map((p) => placeCard(p)).join('')}</div>`;
    const totalPages = Math.max(1, Math.ceil(placeResult.count / config.pageSize));
    content += pagination({ page, totalPages, basePath: '/search', query: { ...query, page: '' } });
  } else {
    content += `
      <div class="state">
        <div class="state__icon"><i data-lucide="SearchX"></i></div>
        <h3>No matches for "${escapeHtml(q)}"</h3>
        <p>Try a different keyword, or browse by district or experience.</p>
        <div class="action-bar" style="justify-content:center">
          <a class="btn btn--primary" href="${href('/destinations')}">Browse all destinations</a>
          <a class="btn btn--ghost" href="${href('/districts')}">All districts</a>
        </div>
      </div>`;
  }
  content += `</section>`;

  return publicLayout(content);
}

export function searchSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--places">${skeletonGrid(6)}</div></div>`);
}