import { href } from '../config.js';
import { publicLayout } from '../components/layout.js';
import { sectionHead } from './shared.js';
import { placeCard, divisionCard, districtCard, categoryCard, experienceTile, guideCard } from '../components/cards.js';
import { placeholderImage } from '../placeholder.js';
import { skeletonGrid } from '../components/skeleton.js';
import { listDivisions } from '../api/divisions.js';
import { listDistricts } from '../api/districts.js';
import { listCategories } from '../api/categories.js';
import { listPlaces } from '../api/places.js';
import { getSettings } from '../api/settings.js';
import { getState } from '../state.js';
import { escapeHtml } from '../utils.js';
import { navigate as navigateTo } from '../router.js';

const QUICK_FILTERS = [
  ['Beaches', 'beaches', 'Waves'],
  ['Hills', 'hills', 'Mountain'],
  ['Nature', 'nature', 'Leaf'],
  ['Historical', 'historical', 'Landmark'],
  ['Adventure', 'adventure', 'Tent'],
  ['Family', 'family', 'Users'],
  ['Weekend', 'weekend', 'CalendarDays'],
];

export async function homePage() {
  const state = getState();
  const [settings, divisions, categories] = await Promise.all([
    state.settingsLoaded ? Promise.resolve(state.settings) : getSettings(),
    listDivisions(),
    listCategories(),
  ]);

  const heroImg = settings.hero_image || placeholderImage('Bangladesh', 'nature', { width: 1920, height: 1080 });

  const [featured, districts, nature, historical, beaches, hills, weekend] = await Promise.all([
    listPlaces({ featured: true, pageSize: 8, sort: 'popular' }),
    listDistricts({}),
    listPlaces({ categorySlug: 'nature', pageSize: 4, sort: 'popular' }),
    listPlaces({ categorySlug: 'historical', pageSize: 4, sort: 'popular' }),
    listPlaces({ categorySlug: 'beaches', pageSize: 4, sort: 'popular' }),
    listPlaces({ categorySlug: 'hills', pageSize: 4, sort: 'popular' }),
    listPlaces({ categorySlug: 'adventure', pageSize: 4, sort: 'popular' }),
  ]);

  const counts = await Promise.all(divisions.map((d) => import('../api/divisions.js').then((m) => m.divisionStats(d.slug).catch(() => ({ places: 0 })))));
  const divCountMap = {};
  divisions.forEach((d, i) => {
    divCountMap[d.slug] = counts[i]?.places || 0;
  });

  const sections = settings.homepage_sections || {};
  const featuredPlaces = featured.data || [];

  let html = '';

  // Hero
  html += `
    <section class="hero">
      <div class="hero__bg" style="background-image:url('${heroImg}')" role="img" aria-label="Scenic Bangladesh landscape"></div>
      <div class="container hero__content">
        <span class="hero__eyebrow"><i data-lucide="Compass"></i> Bangladesh Travel Guide</span>
        <h1>${escapeHtml(settings.hero_title || 'Discover Bangladesh, One Journey at a Time')}</h1>
        <p class="hero__lead">${escapeHtml(settings.hero_subtitle || '')}</p>
        <div class="hero__search">
          <div class="hero__search-label">Where do you want to go?</div>
          <form class="hero__search-row" id="hero-search-form">
            <div class="input-wrap">
              <i data-lucide="Search"></i>
              <input class="input" id="hero-search-input" type="search" placeholder="Search destinations, cities, districts..." aria-label="Search destinations" />
            </div>
            <button class="btn btn--primary btn--lg" type="submit">Explore Bangladesh</button>
          </form>
          <div class="hero__quick" aria-label="Quick filters">
            ${QUICK_FILTERS.map(([label, slug, icon]) => `<a class="quick-chip" href="${href(`/categories/${slug}`)}"><i data-lucide="${icon}"></i> ${label}</a>`).join('')}
          </div>
        </div>
        <div class="hero__stats">
          <div class="hero__stat"><strong>${divisions.length}</strong><span>Divisions</span></div>
          <div class="hero__stat"><strong>64</strong><span>Districts</span></div>
          <div class="hero__stat"><strong>1000+</strong><span>Places to explore</span></div>
          <div class="hero__stat"><strong>4</strong><span>UNESCO sites</span></div>
        </div>
      </div>
    </section>`;

  // Featured
  if (sections.featured !== false && featuredPlaces.length) {
    html += `<section class="home-section"><div class="container">
      ${sectionHead({ title: 'Featured Destinations', lead: 'The places every traveller falls in love with first.', link: '/destinations', linkLabel: 'View all' })}
      <div class="grid grid--places">${featuredPlaces.map((p) => placeCard(p)).join('')}</div>
    </div></section>`;
  }

  // Explore Bangladesh
  if (sections.divisions !== false) {
    html += `<section class="home-section home-section--alt"><div class="container">
      ${sectionHead({ title: 'Explore Bangladesh', lead: 'Eight divisions, eight worlds of travel.', link: '/destinations', linkLabel: 'Explore all' })}
      <div class="explore-banner">
        <div>
          <h2>From the Bay of Bengal to the Himalayan foothills</h2>
          <p>Beaches, hills, haors, tea gardens, mangrove forests and ancient cities — one country, endless journeys.</p>
        </div>
        <div style="text-align:right"><a class="btn btn--surface" href="${href('/destinations')}">Start exploring <i data-lucide="ArrowRight"></i></a></div>
      </div>
      <div class="grid grid--divisions">${divisions.map((d) => divisionCard(d, divCountMap[d.slug])).join('')}</div>
    </div></section>`;
  }

  // Districts explorer
  if (sections.districts !== false) {
    const featuredDistricts = districts.filter((d) => d.featured).slice(0, 8);
    const shown = featuredDistricts.length ? featuredDistricts : districts.slice(0, 8);
    const distCounts = {};
    await Promise.all(shown.map(async (d) => {
      try {
        const mod = await import('../api/districts.js');
        const s = await mod.districtStats(d.id);
        distCounts[d.id] = s.places;
      } catch { distCounts[d.id] = 0; }
    }));
    html += `<section class="home-section"><div class="container">
      ${sectionHead({ title: 'Explore by District', lead: 'Every one of Bangladesh’s 64 districts has its own story.', link: '/districts', linkLabel: 'All districts' })}
      <div class="grid grid--districts">${shown.map((d) => districtCard(d, distCounts[d.id])).join('')}</div>
    </div></section>`;
  }

  // Popular experiences (categories)
  if (sections.experiences !== false) {
    const topCats = categories.slice(0, 8);
    const catCounts = {};
    await Promise.all(topCats.map(async (c) => {
      try {
        const mod = await import('../api/categories.js');
        const s = await mod.categoryStats(c.id);
        catCounts[c.id] = s.places;
      } catch { catCounts[c.id] = 0; }
    }));
    html += `<section class="home-section home-section--alt"><div class="container">
      ${sectionHead({ title: 'Popular Travel Experiences', lead: 'Pick a mood — we’ll show you where.', link: '/categories', linkLabel: 'All experiences' })}
      <div class="grid grid--categories">${topCats.map((c) => categoryCard(c, catCounts[c.id])).join('')}</div>
    </div></section>`;
  }

  // Themed rows
  const themedRows = [
    { key: 'nature', title: 'Nature Destinations', lead: 'Forests, rivers and hidden lakes.', places: nature.data || [] },
    { key: 'historical', title: 'Historical Destinations', lead: 'Forts, palaces and ancient cities.', places: historical.data || [] },
    { key: 'beaches', title: 'Beach Destinations', lead: 'Golden sand along the Bay of Bengal.', places: beaches.data || [] },
    { key: 'hills', title: 'Hill Destinations', lead: 'The misty peaks of the Hill Tracts.', places: hills.data || [] },
  ];
  let alt = false;
  for (const row of themedRows) {
    if (row.key === 'nature' && sections.nature === false) continue;
    if (row.key === 'historical' && sections.historical === false) continue;
    if (row.key === 'beaches' && sections.beaches === false) continue;
    if (row.key === 'hills' && sections.hills === false) continue;
    if (!row.places.length) continue;
    alt = !alt;
    html += `<section class="home-section ${alt ? 'home-section--alt' : ''}"><div class="container">
      ${sectionHead({ title: row.title, lead: row.lead, link: `/categories/${row.key}`, linkLabel: 'View more' })}
      <div class="grid grid--places">${row.places.map((p) => placeCard(p)).join('')}</div>
    </div></section>`;
  }

  // Weekend trips
  if (sections.weekend !== false) {
    html += `<section class="home-section"><div class="container">
      ${sectionHead({ title: 'Weekend Trip Ideas', lead: 'Short escapes for long weekends.', link: '/categories/adventure', linkLabel: 'More ideas' })}
      <div class="grid grid--experiences">
        ${experienceTile({ title: 'Escape to Sreemangal', subtitle: 'Tea gardens & quiet mornings', categorySlug: 'tea-gardens', path: href('/places/sreemangal-tea-gardens') })}
        ${experienceTile({ title: 'Rangamati by the Lake', subtitle: 'Boats, bridges & tribal villages', categorySlug: 'lakes', path: href('/places/kaptai-lake') })}
        ${experienceTile({ title: 'Weekend at Cox’s Bazar', subtitle: 'The world’s longest beach', categorySlug: 'beaches', path: href('/places/cox-s-bazar-beach') })}
        ${experienceTile({ title: 'Sundarbans Safari', subtitle: 'Tigers, deer & mangroves', categorySlug: 'forests', path: href('/places/sundarbans') })}
        ${experienceTile({ title: 'Sajek Above the Clouds', subtitle: 'Hill cabins & sunrise', categorySlug: 'hills', path: href('/places/sajek-valley') })}
        ${experienceTile({ title: 'Ancient Paharpur', subtitle: 'A UNESCO monastery', categorySlug: 'archaeological', path: href('/places/paharpur-somapura-mahavihara') })}
      </div>
    </div></section>`;
  }

  // Travel inspiration / guide
  if (sections.guide !== false) {
    html += `<section class="home-section home-section--alt"><div class="container">
      ${sectionHead({ title: 'Bangladesh Travel Guide', lead: 'Plan the perfect trip with our practical guides.', link: '/destinations', linkLabel: 'Browse all' })}
      <div class="guide-grid">
        ${guideCard({ title: 'Best Time to Visit', text: 'When to catch the beaches, the haors and the hills at their finest.', categorySlug: 'sun', path: href('/categories/nature') })}
        ${guideCard({ title: 'Getting Around', text: 'Buses, trains, launches and flights — how to move across Bangladesh.', categorySlug: 'adventure', path: href('/categories/adventure') })}
        ${guideCard({ title: 'Where to Eat', text: 'From Dhaka street food to Sundarbans river fish.', categorySlug: 'cultural', path: href('/categories/cultural') })}
        ${guideCard({ title: 'Budget Planning', text: 'Smart tips for travelling Bangladesh on any budget.', categorySlug: 'eco-tourism', path: href('/categories/eco-tourism') })}
      </div>
    </div></section>`;
  }

  // Newsletter CTA
  html += `<section class="home-section"><div class="container">
    <div class="newsletter">
      <h2>Plan your journey with us</h2>
      <p class="text-muted">Get travel inspiration, seasonal guides and hidden-gem tips for Bangladesh.</p>
      <form class="newsletter__form" id="newsletter-form">
        <input class="input" type="email" required placeholder="Your email address" aria-label="Email address" />
        <button class="btn btn--primary" type="submit">Subscribe</button>
      </form>
    </div>
  </div></section>`;

  return publicLayout(html, { settings });
}

export function homePageSkeleton() {
  return publicLayout(`
    <div class="hero"><div class="skeleton" style="position:absolute;inset:0;border-radius:0"></div></div>
    <div class="container" style="padding-top:32px;">
      <div class="grid grid--places">${skeletonGrid(6)}</div>
    </div>`);
}

export function bindHome() {
  const form = document.getElementById('hero-search-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('hero-search-input').value.trim();
    if (q) navigateTo(`/search?q=${encodeURIComponent(q)}`);
    else navigateTo('/destinations');
  });
}