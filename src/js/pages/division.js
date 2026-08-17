import { publicLayout } from '../components/layout.js';
import { crumb, pageHero, loadErrorBlock, sectionHead } from './shared.js';
import { placeCard, districtCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { pagination } from '../components/pagination.js';
import { getDivision, divisionStats } from '../api/divisions.js';
import { listDistricts } from '../api/districts.js';
import { listPlaces } from '../api/places.js';
import { setMeta, breadcrumbLd, setJsonLd } from '../seo.js';
import { config, href } from '../config.js';
import { coverImage } from '../components/cards.js';
import { escapeHtml } from '../utils.js';

export async function divisionPage(params) {
  const slug = params[0];
  const division = await getDivision(slug);

  if (!division) {
    return publicLayout(`
      <div class="state" style="min-height:60vh">
        <div class="state__icon state__icon--error"><i data-lucide="AlertTriangle"></i></div>
        <h3>Division not found</h3>
        <p>The division "${escapeHtml(slug)}" does not exist.</p>
        <a class="btn btn--primary" href="${href('/destinations')}">Browse destinations</a>
      </div>`);
  }

  const [stats, districts, places] = await Promise.all([
    divisionStats(slug),
    listDistricts({ divisionId: division.id }),
    listPlaces({ divisionId: division.id, pageSize: 12 }),
  ]);

  setMeta({
    title: `${division.name} — Explore the Division`,
    description: division.description || `Discover the best destinations in ${division.name} division of Bangladesh.`,
    routePath: `/destinations/${division.slug}`,
    image: division.cover_image || undefined,
  });
  setJsonLd(breadcrumbLd([
    { name: 'Home', url: href('/') },
    { name: 'Destinations', url: href('/destinations') },
    { name: division.name, url: href(`/destinations/${division.slug}`) },
  ]));

  const heroImg = coverImage(division, 'nature');
  const content = `
    ${pageHero({
      title: `${division.name} Division`,
      lead: division.description,
      crumb: crumb([
        { label: 'Destinations', url: '/destinations' },
        { label: division.name },
      ]),
      extra: `<span class="page-hero__count"><i data-lucide="MapPin"></i> ${stats.places} destinations · ${stats.districts} districts</span>`,
    })}

    <section class="container" style="padding-top:24px;">
      <div class="stat-row">
        <div class="stat-box"><strong>${stats.districts}</strong><span>Districts</span></div>
        <div class="stat-box"><strong>${stats.places}</strong><span>Destinations</span></div>
        <div class="stat-box"><strong>${districts.length}</strong><span>Explore now</span></div>
      </div>

      ${sectionHead({ title: `Popular in ${division.name}`, lead: 'The must-see places of the division.', link: `/destinations?division=${division.slug}`, linkLabel: 'View all' })}
      <div class="grid grid--places">${places.data.length ? places.data.map((p) => placeCard(p)).join('') : `<p class="text-muted">Destinations are being added for this division.</p>`}</div>

      ${sectionHead({ title: `Districts of ${division.name}`, lead: 'Explore the districts within the division.', link: `/districts?division=${division.slug}`, linkLabel: 'All districts' })}
      <div class="grid grid--districts">${districts.map((d) => districtCard(d)).join('')}</div>

      <div style="margin-top:48px;">
        <div class="cta-banner">
          <h2>Plan your trip to ${division.name}</h2>
          <p>Browse more destinations, build your favorites, and share the journey.</p>
          <div class="cta-banner__actions">
            <a class="btn btn--surface" href="${href('/destinations?division=' + division.slug)}">Explore ${escapeHtml(division.name)}</a>
            <a class="btn btn--outline" href="${href('/categories')}">Browse experiences</a>
          </div>
        </div>
      </div>
    </section>`;

  return publicLayout(content);
}

export function divisionSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--places">${skeletonGrid(6)}</div></div>`);
}