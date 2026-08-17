// In-browser demo adapter. When Supabase credentials are absent the site runs
// fully against this local dataset so it can be previewed without a backend.
import { seedDivisionsList, seedDistrictsList, seedCategoriesList, seedPlacesList } from '../../data/seed-data.js';
import { clampNum } from '../utils.js';

const now = () => new Date().toISOString();

const DB_KEY = 'bdw:demo-db:v2';

function buildDb() {
  try {
    const saved = localStorage.getItem(DB_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    /* corrupted snapshot — rebuild below */
  }
  const divisions = seedDivisionsList.map((d) => ({
    id: `div-${d.slug}`, slug: d.slug, name: d.name, bn_name: d.bn_name,
    description: d.description || '', cover_image: d.cover_image || null,
    featured: Boolean(d.featured), sort_order: d.sort_order || 0,
    created_at: now(), updated_at: now(),
  }));
  const categories = seedCategoriesList.map((c) => ({
    id: `cat-${c.slug}`, slug: c.slug, name: c.name, bn_name: c.bn_name || '',
    icon: c.icon || '', description: c.description || '', cover_image: c.cover_image || null,
    sort_order: c.sort_order || 0, created_at: now(), updated_at: now(),
  }));
  const districts = seedDistrictsList.map((d) => {
    const div = divisions.find((x) => x.slug === d.division);
    return {
      id: `dist-${d.slug}`, slug: d.slug, name: d.name, bn_name: d.bn_name || '',
      division_id: div ? div.id : null, division_slug: div ? div.slug : '',
      division_name: div ? div.name : '', division_bn_name: div ? div.bn_name : '',
      description: d.description || '', cover_image: d.cover_image || null,
      featured: Boolean(d.featured), sort_order: d.sort_order || 0,
      created_at: now(), updated_at: now(),
    };
  });
  const places = seedPlacesList.map((p) => {
    const div = divisions.find((x) => x.slug === p.division);
    const dist = districts.find((x) => x.slug === p.district);
    const cat = categories.find((x) => x.slug === p.category);
    return {
      id: `place-${p.slug}`, slug: p.slug, name: p.name, bn_name: p.bn_name || '',
      short_description: p.short_description || '', description: p.description || '',
      division_id: div ? div.id : null, division_slug: div ? div.slug : '',
      division_name: div ? div.name : '', division_bn_name: div ? div.bn_name : '',
      district_id: dist ? dist.id : null, district_slug: dist ? dist.slug : '',
      district_name: dist ? dist.name : '', district_bn_name: dist ? dist.bn_name : '',
      category_id: cat ? cat.id : null, category_slug: cat ? cat.slug : '',
      category_name: cat ? cat.name : '', category_bn_name: cat ? cat.bn_name : '',
      category_icon: cat ? cat.icon : '',
      latitude: p.latitude ?? null, longitude: p.longitude ?? null, address: p.address || '',
      cover_image: p.cover_image || null, gallery: p.gallery || [],
      best_time_to_visit: p.best_time_to_visit || '', recommended_duration: p.recommended_duration || '',
      estimated_budget: p.estimated_budget || '', entry_fee: p.entry_fee || '', opening_hours: p.opening_hours || '',
      transportation: p.transportation || {}, accommodation_info: p.accommodation_info || '',
      food_info: p.food_info || '', things_to_do: p.things_to_do || [],
      travel_tips: p.travel_tips || '', safety_information: p.safety_information || '',
      accessibility: p.accessibility || '',
      featured: Boolean(p.featured), published: true, views: p.views || 500 + Math.floor(Math.random() * 4000),
      created_at: now(), updated_at: now(),
    };
  });
return { divisions, districts, categories, places };
}

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(getDb()));
  } catch (e) {
    /* storage full/unavailable — keep in-memory only */
  }
}

let db = null;
const getDb = () => (db || (db = buildDb()));

export const listDivisions = () => [...getDb().divisions].sort((a, b) => a.sort_order - b.sort_order);
export const getDivision = (slug) => getDb().divisions.find((d) => d.slug === slug) || null;
export const getDivisionById = (id) => getDb().divisions.find((d) => d.id === id) || null;
export const listCategories = () => [...getDb().categories].sort((a, b) => a.sort_order - b.sort_order);
export const getCategory = (slug) => getDb().categories.find((c) => c.slug === slug) || null;
export const getCategoryById = (id) => getDb().categories.find((c) => c.id === id) || null;

export function listDistricts({ divisionId, q } = {}) {
  let rows = [...getDb().districts];
  if (divisionId) rows = rows.filter((d) => d.division_id === divisionId);
  if (q) {
    const n = q.toLowerCase();
    rows = rows.filter((d) => d.name.toLowerCase().includes(n) || d.bn_name.toLowerCase().includes(n) || d.division_name.toLowerCase().includes(n));
  }
  return rows.sort((a, b) => a.sort_order - b.sort_order);
}

export const getDistrict = (slug) => getDb().districts.find((d) => d.slug === slug) || null;
export const getDistrictById = (id) => getDb().districts.find((d) => d.id === id) || null;

function applyFilters(rows, f) {
  let out = [...rows];
  if (f.divisionId) out = out.filter((p) => p.division_id === f.divisionId);
  if (f.districtId) out = out.filter((p) => p.district_id === f.districtId);
  if (f.categoryId) out = out.filter((p) => p.category_id === f.categoryId);
  if (f.categorySlug) out = out.filter((p) => p.category_slug === f.categorySlug);
  if (f.divisionSlug) out = out.filter((p) => p.division_slug === f.divisionSlug);
  if (f.districtSlug) out = out.filter((p) => p.district_slug === f.districtSlug);
  if (f.featured) out = out.filter((p) => p.featured);
  if (f.publishedOnly !== false) out = out.filter((p) => p.published);
  else out = out.filter((p) => !p.published);
  if (f.q) {
    const n = f.q.toLowerCase();
    out = out.filter((p) =>
      [p.name, p.bn_name, p.short_description, p.description, p.district_name, p.division_name, p.category_name]
        .join(' ').toLowerCase().includes(n)
    );
  }
  return out;
}

function applySort(rows, sort) {
  const out = [...rows];
  switch (sort) {
    case 'popular': return out.sort((a, b) => b.views - a.views);
    case 'az': return out.sort((a, b) => a.name.localeCompare(b.name));
    case 'newest': return out.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    case 'budget': {
      const cost = (p) => {
        const m = String(p.estimated_budget || '').match(/[\d,]+/);
        return m ? parseInt(m[0].replace(/,/g, ''), 10) : Number.MAX_SAFE_INTEGER;
      };
      return out.sort((a, b) => cost(a) - cost(b));
    }
    default: return out.sort((a, b) => Number(b.featured) - Number(a.featured) || b.views - a.views);
  }
}

export function listPlaces(f = {}) {
  const filtered = applySort(applyFilters(getDb().places, f), f.sort);
  const total = filtered.length;
  const page = clampNum(f.page, 1, 999) || 1;
  const size = f.pageSize || 12;
  const start = (page - 1) * size;
  return { data: filtered.slice(start, start + size), count: total };
}

export const getPlace = (slug) => getDb().places.find((p) => p.slug === slug) || null;
export const getPlaceById = (id) => getDb().places.find((p) => p.id === id) || null;

export function nearbyPlaces(place, limit = 4) {
  if (!place) return [];
  const same = getDb().places.filter((p) => p.district_id === place.district_id && p.id !== place.id);
  const out = same.slice(0, limit);
  if (out.length < limit) {
    const extra = getDb().places.filter(
      (p) => p.division_id === place.division_id && p.id !== place.id && !out.some((o) => o.id === p.id)
    );
    out.push(...extra.slice(0, limit - out.length));
  }
  return out;
}

export function relatedPlaces(place, limit = 4) {
  if (!place) return [];
  const same = getDb().places.filter((p) => p.category_id === place.category_id && p.id !== place.id);
  const out = same.slice(0, limit);
  if (out.length < limit) {
    const extra = getDb().places.filter(
      (p) => p.division_id === place.division_id && p.id !== place.id && !out.some((o) => o.id === p.id)
    );
    out.push(...extra.slice(0, limit - out.length));
  }
  return out;
}

export function searchAll(q, limit = 5) {
  const n = String(q || '').toLowerCase().trim();
  const match = (text) => (text || '').toLowerCase().includes(n);
  const places = getDb().places.filter((p) => p.published && (match(p.name) || match(p.bn_name) || match(p.short_description) || match(p.district_name) || match(p.division_name) || match(p.category_name))).slice(0, limit);
  const districts = getDb().districts.filter((d) => match(d.name) || match(d.bn_name) || match(d.division_name)).slice(0, limit);
  const divisions = getDb().divisions.filter((d) => match(d.name) || match(d.bn_name)).slice(0, limit);
  const categories = getDb().categories.filter((c) => match(c.name) || match(c.bn_name)).slice(0, limit);
  return { places, districts, divisions, categories };
}

export function getSettings() {
  const set = {};
  const apply = (k, v) => { set[k] = v; };
  apply('site_name', 'Discover Bangladesh');
  apply('hero_title', 'Discover Bangladesh, One Journey at a Time');
  apply('hero_subtitle', 'Explore beaches, hills, forests, rivers, heritage sites and unforgettable local experiences.');
  apply('hero_image', '');
  apply('footer_text', 'Discover Bangladesh is a travel guide built with love for the beautiful country of Bangladesh.');
  apply('contact_email', 'hello@discoverbangladesh.dev');
  apply('social', { facebook: '', instagram: '', twitter: '', youtube: '' });
  apply('featured_places', []);
  apply('homepage_sections', { featured: true, divisions: true, districts: true, experiences: true, nature: true, historical: true, beaches: true, hills: true, weekend: true, inspiration: true, guide: true });
  return set;
}

export function getSetting(key, fallback = null) {
  return getSettings()[key] ?? fallback;
}

export function incrementViews(slug) {
  const p = getPlace(slug);
  if (p) p.views = (p.views || 0) + 1;
  return p;
}

export const isLocal = true;
// ---- Admin mutations (persisted to localStorage so they survive refresh) ----
let seqCounter = null;
const nextId = (p) => {
  if (seqCounter === null) {
    const nums = [...getDb().places, ...getDb().divisions, ...getDb().districts, ...getDb().categories]
      .map((r) => /-(\d+)$/.exec(r.id)?.[1])
      .filter(Boolean)
      .map(Number);
    seqCounter = nums.length ? Math.max(...nums) : 100000;
  }
  return `${p}-${(seqCounter += 1)}`;
};

export function upsertPlace(row) {
  const dbx = getDb();
if (row.id && dbx.places.some((p) => p.id === row.id)) {
    const i = dbx.places.findIndex((p) => p.id === row.id);
    dbx.places[i] = { ...dbx.places[i], ...row, updated_at: now() };
    persist();
    return dbx.places[i];
  }
  const rec = {
    ...row,
    id: row.id || nextId('place'),
    slug: row.slug || `place-${Date.now()}`,
    published: row.published !== undefined ? row.published : true,
    created_at: now(),
    updated_at: now(),
  };
dbx.places.unshift(rec);
  persist();
  return rec;
}

export function deletePlace(id) {
  getDb().places = getDb().places.filter((p) => p.id !== id);
  persist();
  return true;
}

export function upsertDivision(row) {
  const dbx = getDb();
  if (row.id && dbx.divisions.some((d) => d.id === row.id)) {
    const i = dbx.divisions.findIndex((d) => d.id === row.id);
    dbx.divisions[i] = { ...dbx.divisions[i], ...row, updated_at: now() };
    return dbx.divisions[i];
  }
const rec = { ...row, id: row.id || nextId('div'), slug: row.slug || nextId('div'), created_at: now(), updated_at: now() };
  dbx.divisions.push(rec);
  persist();
  return rec;
}

export function deleteDivision(id) {
  getDb().divisions = getDb().divisions.filter((d) => d.id !== id);
  persist();
  return true;
}

export function upsertDistrict(row) {
  const dbx = getDb();
  if (row.id && dbx.districts.some((d) => d.id === row.id)) {
    const i = dbx.districts.findIndex((d) => d.id === row.id);
    dbx.districts[i] = { ...dbx.districts[i], ...row, updated_at: now() };
    return dbx.districts[i];
  }
const rec = { ...row, id: row.id || nextId('dist'), slug: row.slug || nextId('dist'), created_at: now(), updated_at: now() };
  dbx.districts.push(rec);
  persist();
  return rec;
}

export function deleteDistrict(id) {
  getDb().districts = getDb().districts.filter((d) => d.id !== id);
  persist();
  return true;
}

export function upsertCategory(row) {
  const dbx = getDb();
  if (row.id && dbx.categories.some((c) => c.id === row.id)) {
    const i = dbx.categories.findIndex((c) => c.id === row.id);
    dbx.categories[i] = { ...dbx.categories[i], ...row, updated_at: now() };
    return dbx.categories[i];
  }
const rec = { ...row, id: row.id || nextId('cat'), slug: row.slug || nextId('cat'), created_at: now(), updated_at: now() };
  dbx.categories.push(rec);
  persist();
  return rec;
}

export function deleteCategory(id) {
  getDb().categories = getDb().categories.filter((c) => c.id !== id);
  persist();
  return true;
}
