import { publicLayout } from '../components/layout.js';
import { crumb, pageHero, sectionHead } from './shared.js';
import { placeCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { getCategory, categoryStats } from '../api/categories.js';
import { listPlaces } from '../api/places.js';
import { setMeta, breadcrumbLd, setJsonLd } from '../seo.js';
import { href } from '../config.js';
import { escapeHtml } from '../utils.js';

export async function categoryPage(params) {
  const slug = params[0];
  const category = await getCategory(slug);

  if (!category) {
    return publicLayout(`
      <div class="state" style="min-height:60vh">
        <div class="state__icon state__icon--error"><i data-lucide="AlertTriangle"></i></div>
        <h3>Category not found</h3>
        <p>The experience "${escapeHtml(slug)}" does not exist.</p>
        <a class="btn btn--primary" href="${href('/categories')}">Browse experiences</a>
      </div>`);
  }

  const [stats, places] = await Promise.all([
    categoryStats(category.id),
    listPlaces({ categoryId: category.id, pageSize: 24 }),
  ]);

  setMeta({
    title: `${category.name} in Bangladesh — Best Places`,
    description: category.description || `Discover the best ${category.name} destinations across Bangladesh.`,
    routePath: `/categories/${category.slug}`,
    image: category.cover_image || undefined,
  });
  setJsonLd(breadcrumbLd([
    { name: 'Home', url: href('/') },
    { name: 'Experiences', url: href('/categories') },
    { name: category.name, url: href(`/categories/${category.slug}`) },
  ]));

  const content = `
    ${pageHero({
      title: category.name,
      lead: category.description,
      crumb: crumb([
        { label: 'Experiences', url: '/categories' },
        { label: category.name },
      ]),
      extra: `<span class="page-hero__count"><i data-lucide="MapPin"></i> ${stats.places} destinations</span>`,
    })}

    <section class="container" style="padding-top:24px;">
      ${places.data.length
        ? `<div class="grid grid--places">${places.data.map((p) => placeCard(p)).join('')}</div>`
        : `<div class="state"><div class="state__icon"><i data-lucide="MapPinned"></i></div><h3>No destinations yet</h3><p>We’re adding ${escapeHtml(category.name)} destinations. Check back soon.</p></div>`}

      <div style="margin-top:48px;">
        <div class="cta-banner">
          <h2>Love ${escapeHtml(category.name)} trips?</h2>
          <p>Save your favorite places and plan a perfect itinerary.</p>
          <div class="cta-banner__actions">
            <a class="btn btn--surface" href="${href('/destinations')}">Browse all destinations</a>
            <a class="btn btn--outline" href="${href('/favorites')}">My favorites</a>
          </div>
        </div>
      </div>
    </section>`;

  return publicLayout(content);
}

export function categorySkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--places">${skeletonGrid(6)}</div></div>`);
}