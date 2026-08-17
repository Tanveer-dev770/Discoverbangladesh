import { publicLayout } from '../components/layout.js';
import { crumb, pageHero, sectionHead, loadErrorBlock } from './shared.js';
import { placeCard, divisionCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { getDistrict, districtStats } from '../api/districts.js';
import { getDivision } from '../api/divisions.js';
import { listPlaces } from '../api/places.js';
import { setMeta, breadcrumbLd, setJsonLd } from '../seo.js';
import { href } from '../config.js';
import { escapeHtml } from '../utils.js';
import { coverImage } from '../components/cards.js';

export async function districtPage(params) {
  const slug = params[0];
  const district = await getDistrict(slug);

  if (!district) {
    return publicLayout(`
      <div class="state" style="min-height:60vh">
        <div class="state__icon state__icon--error"><i data-lucide="AlertTriangle"></i></div>
        <h3>District not found</h3>
        <p>The district "${escapeHtml(slug)}" does not exist.</p>
        <a class="btn btn--primary" href="${href('/districts')}">Browse districts</a>
      </div>`);
  }

  const division = district.division_id ? await getDivision(district.division_slug) : null;

  const [stats, places] = await Promise.all([
    districtStats(district.id),
    listPlaces({ districtId: district.id, pageSize: 12 }),
  ]);

  setMeta({
    title: `${district.name} — Places to Visit & Things to Do`,
    description: district.description || `Explore the best places to visit in ${district.name}, Bangladesh.`,
    routePath: `/districts/${district.slug}`,
    image: district.cover_image || undefined,
  });
  setJsonLd(breadcrumbLd([
    { name: 'Home', url: href('/') },
    { name: 'Districts', url: href('/districts') },
    { name: district.name, url: href(`/districts/${district.slug}`) },
  ]));

  const heroImg = coverImage(district, 'nature');
  const content = `
    ${pageHero({
      title: `${district.name} District`,
      lead: district.description,
      crumb: crumb([
        { label: 'Districts', url: '/districts' },
        ...(division ? [{ label: division.name, url: `/destinations/${division.slug}` }] : []),
        { label: district.name },
      ]),
      extra: `<span class="page-hero__count"><i data-lucide="MapPin"></i> ${stats.places} destinations</span>`,
    })}

    <section class="container" style="padding-top:24px;">
      <div class="stat-row">
        <div class="stat-box"><strong>${stats.places}</strong><span>Destinations</span></div>
        <div class="stat-box"><strong>${district.population ? formatNumber(district.population) : '—'}</strong><span>Population</span></div>
        <div class="stat-box"><strong>${district.area ? formatNumber(district.area) + ' km²' : '—'}</strong><span>Area</span></div>
      </div>

      ${sectionHead({ title: `Places to Visit in ${district.name}`, lead: 'Top tourist attractions, curated for you.', link: `/destinations?district=${district.slug}`, linkLabel: 'View all' })}
      <div class="grid grid--places">${places.data.length ? places.data.map((p) => placeCard(p)).join('') : `<p class="text-muted">Destinations are being added for this district.</p>`}</div>

      <div style="margin-top:48px;">
        <div class="cta-banner">
          <h2>More ways to explore Bangladesh</h2>
          <p>Browse all 64 districts and find your next adventure.</p>
          <div class="cta-banner__actions">
            <a class="btn btn--surface" href="${href('/districts')}">All districts</a>
            <a class="btn btn--outline" href="${href('/categories')}">Browse experiences</a>
          </div>
        </div>
      </div>
    </section>`;

  return publicLayout(content);
}

function formatNumber(n) {
  return Number(n).toLocaleString('en-US');
}

export function districtSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--places">${skeletonGrid(6)}</div></div>`);
}