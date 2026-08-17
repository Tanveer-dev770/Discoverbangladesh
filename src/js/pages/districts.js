import { publicLayout } from '../components/layout.js';
import { crumb, pageHero, sectionHead } from './shared.js';
import { districtCard } from '../components/cards.js';
import { skeletonGrid } from '../components/skeleton.js';
import { listDivisions } from '../api/divisions.js';
import { listDistricts, districtStats } from '../api/districts.js';
import { href } from '../config.js';
import { debounce } from '../utils.js';
import { setMeta } from '../seo.js';

export async function districtsPage(params, query) {
  const division = query.division || '';
  const divisions = await listDivisions();
  const all = await listDistricts({ divisionSlug: division || undefined });

  setMeta({
    title: 'Districts of Bangladesh',
    description: 'Explore all 64 districts of Bangladesh, from Cox’s Bazar to Panchagarh.',
    routePath: '/districts',
  });

  const counts = {};
  await Promise.all(all.map(async (d) => {
    try {
      const s = await districtStats(d.id);
      counts[d.id] = s.places;
    } catch { counts[d.id] = 0; }
  }));

  const content = `
    ${pageHero({
      title: 'Explore by District',
      lead: 'All 64 districts of Bangladesh — pick one and start exploring.',
      crumb: crumb([{ label: 'Districts' }]),
      extra: `<span class="page-hero__count"><i data-lucide="Layers"></i> ${all.length} districts</span>`,
    })}

    <section class="container" style="padding-top:24px;">
      <div class="district-tools">
        <div class="district-search">
          <i data-lucide="Search"></i>
          <input class="input" id="district-search" type="search" placeholder="Search districts..." aria-label="Search districts" />
        </div>
        <select class="select" id="district-filter" aria-label="Filter by division" onchange="location.href=this.value" style="width:auto;min-width:220px;">
          <option value="${href('/districts')}">All divisions</option>
          ${divisions.map((d) => `<option value="${href(`/districts?division=${d.slug}`)}" ${division === d.slug ? 'selected' : ''}>${escape(d.name)}</option>`).join('')}
        </select>
      </div>
      <div class="grid grid--districts" id="district-grid">
        ${all.map((d) => districtCard(d, counts[d.id])).join('')}
      </div>
    </section>`;

  const html = publicLayout(content);

  // defer binding until DOM is in place
  setTimeout(() => bindDistrictSearch(all, counts), 0);
  return html;
}

function escape(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

function bindDistrictSearch(districts, counts) {
  const input = document.getElementById('district-search');
  if (!input) return;
  const grid = document.getElementById('district-grid');
  const onInput = debounce((e) => {
    const q = e.target.value.trim().toLowerCase();
    const filtered = districts.filter((d) =>
      d.name.toLowerCase().includes(q) ||
      d.bn_name.toLowerCase().includes(q) ||
      d.division_name.toLowerCase().includes(q)
    );
    grid.innerHTML = filtered.length
      ? filtered.map((d) => districtCard(d, counts[d.id])).join('')
      : `<div class="state" style="grid-column:1/-1"><p class="text-muted">No districts match "${e.target.value.trim()}".</p></div>`;
    const { refreshIcons } = { refreshIcons: () => {} };
    // refresh icons for the re-rendered cards
    import('../components/icons.js').then((m) => m.refreshIcons());
  }, 200);
  input.addEventListener('input', onInput);
}

export function districtsSkeleton() {
  return publicLayout(`
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;"><div class="grid grid--districts">${skeletonGrid(8)}</div></div>`);
}