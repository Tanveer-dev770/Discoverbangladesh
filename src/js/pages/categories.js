import { publicLayout } from '../components/layout.js';
import { crumb, pageHero, sectionHead } from './shared.js';
import { categoryCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { listCategories, categoryStats } from '../api/categories.js';
import { href } from '../config.js';
import { setMeta } from '../seo.js';
import { escapeHtml } from '../utils.js';

export async function categoriesPage() {
  const categories = await listCategories();

  setMeta({
    title: 'Travel Experiences — Find Your Kind of Journey',
    description: 'Beaches, hills, heritage, wildlife, food and more — explore Bangladesh by experience.',
    routePath: '/categories',
  });

  const counts = {};
  await Promise.all(categories.map(async (c) => {
    try {
      const s = await categoryStats(c.id);
      counts[c.id] = s.places;
    } catch { counts[c.id] = 0; }
  }));

  const content = `
    ${pageHero({
      title: 'Travel Experiences',
      lead: 'Whatever you love, Bangladesh has a place for it. Pick a category and start exploring.',
      crumb: crumb([{ label: 'Experiences' }]),
      extra: `<span class="page-hero__count"><i data-lucide="Tags"></i> ${categories.length} experiences</span>`,
    })}

    <section class="container" style="padding-top:24px;">
      <div class="category-legend">
        ${categories.map((c) => `<a class="category-legend__item" href="${href(`/categories/${c.slug}`)}">${escapeHtml(c.name)}</a>`).join('')}
      </div>
      <div class="grid grid--categories">
        ${categories.map((c) => categoryCard(c, counts[c.id])).join('')}
      </div>
    </section>`;

  return publicLayout(content);
}

export function categoriesSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--categories">${skeletonGrid(8)}</div></div>`);
}