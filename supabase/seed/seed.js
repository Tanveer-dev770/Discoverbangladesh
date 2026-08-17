// Seed script for the Discover Bangladesh Supabase backend.
//
// Usage:
//   1. Apply supabase/migrations/0001_init.sql first.
//   2. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env
//   3. npm run seed
//
// The script imports the same single-source-of-truth dataset the demo mode
// uses, so the live backend and the in-browser preview stay in sync.

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';
import {
  seedDivisionsList,
  seedDistrictsList,
  seedCategoriesList,
  seedPlacesList,
  seedSettings,
} from '../../src/data/seed-data.js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false },
});

const log = (msg) => console.log(`\n=== ${msg} ===`);
const stat = (label, n) => console.log(`  ${label}: ${n}`);

async function upsertAll(table, rows) {
  const { data, error } = await sb.from(table).upsert(rows, { onConflict: 'slug' });
  if (error) throw new Error(`${table}: ${error.message}`);
  return data;
}

async function main() {
  // --- Divisions ---
  log('Seeding divisions');
  const divisions = await upsertAll('divisions', seedDivisionsList.map((d) => ({
    slug: d.slug,
    name: d.name,
    bn_name: d.bn_name,
    description: d.description || '',
    cover_image: d.cover_image || null,
    featured: Boolean(d.featured),
    sort_order: d.sort_order || 0,
  })));
  stat('divisions', divisions.length);

  // --- Categories ---
  log('Seeding categories');
  const categories = await upsertAll('categories', seedCategoriesList.map((c) => ({
    slug: c.slug,
    name: c.name,
    bn_name: c.bn_name || '',
    icon: c.icon || '',
    description: c.description || '',
    cover_image: c.cover_image || null,
    sort_order: c.sort_order || 0,
  })));
  stat('categories', categories.length);

  // --- Districts ---
  log('Seeding districts');
  const divBySlug = {};
  for (const d of divisions) divBySlug[d.slug] = d.id;
  const districts = await upsertAll('districts', seedDistrictsList.map((d) => ({
    slug: d.slug,
    name: d.name,
    bn_name: d.bn_name || '',
    division_id: divBySlug[d.division],
    description: d.description || '',
    cover_image: d.cover_image || null,
    featured: Boolean(d.featured),
    sort_order: d.sort_order || 0,
    population: d.population || null,
    area: d.area || null,
  })));
  stat('districts', districts.length);

  // --- Places ---
  log('Seeding places');
  const distBySlug = {};
  for (const d of districts) distBySlug[d.slug] = d.id;
  const catBySlug = {};
  for (const c of categories) catBySlug[c.slug] = c.id;

  const places = await upsertAll('places', seedPlacesList.map((p) => ({
    slug: p.slug,
    name: p.name,
    bn_name: p.bn_name || '',
    short_description: p.short_description || '',
    description: p.description || '',
    division_id: divBySlug[p.division] || null,
    district_id: distBySlug[p.district] || null,
    category_id: catBySlug[p.category] || null,
    latitude: p.latitude ?? null,
    longitude: p.longitude ?? null,
    address: p.address || '',
    cover_image: p.cover_image || null,
    gallery: p.gallery || [],
    best_time_to_visit: p.best_time_to_visit || '',
    recommended_duration: p.recommended_duration || '',
    estimated_budget: p.estimated_budget || '',
    entry_fee: p.entry_fee || '',
    opening_hours: p.opening_hours || '',
    transportation: p.transportation || {},
    accommodation_info: p.accommodation_info || '',
    food_info: p.food_info || '',
    things_to_do: p.things_to_do || [],
    travel_tips: p.travel_tips || '',
    safety_information: p.safety_information || '',
    accessibility: p.accessibility || '',
    featured: Boolean(p.featured),
    published: p.published !== false,
    views: p.views || 0,
  })));
  stat('places', places.length);

  // --- Settings ---
  log('Seeding site settings');
  const { error: settingsError } = await sb.from('site_settings').upsert(
    seedSettings.map((s) => ({ key: s.key, value: s.value })),
    { onConflict: 'key' }
  );
  if (settingsError) throw new Error(`site_settings: ${settingsError.message}`);
  stat('settings', seedSettings.length);

  console.log('\n✅ Seed complete.');
  console.log(`Total: ${divisions.length} divisions · ${districts.length} districts · ${categories.length} experiences · ${places.length} places`);
}

main().catch((err) => {
  console.error('\n❌ Seed failed:', err.message);
  process.exit(1);
});