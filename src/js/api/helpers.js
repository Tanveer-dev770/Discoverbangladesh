// Shared helpers for shaping Supabase rows into the enriched record shape
// the UI consumes (denormalized names + slugs joined from related tables).

export function flattenPlace(row) {
  const d = row.districts || {};
  const div = row.divisions || {};
  const c = row.categories || {};
  const { districts, divisions, categories, ...rest } = row;
  return {
    ...rest,
    division_id: row.division_id,
    division_slug: div.slug || '',
    division_name: div.name || '',
    division_bn_name: div.bn_name || '',
    district_id: row.district_id,
    district_slug: d.slug || '',
    district_name: d.name || '',
    district_bn_name: d.bn_name || '',
    category_id: row.category_id,
    category_slug: c.slug || '',
    category_name: c.name || '',
    category_bn_name: c.bn_name || '',
    category_icon: c.icon || '',
  };
}

export function flattenDistrict(row) {
  const div = row.divisions || {};
  const { divisions, ...rest } = row;
  return {
    ...rest,
    division_id: row.division_id,
    division_slug: div.slug || '',
    division_name: div.name || '',
    division_bn_name: div.bn_name || '',
  };
}

export function countBy(arr, key) {
  const map = {};
  for (const item of arr || []) {
    const k = item[key];
    map[k] = (map[k] || 0) + 1;
  }
  return map;
}

export function normalizeFilters(f) {
  const out = {};
  if (f.divisionSlug) out.divisionSlug = f.divisionSlug;
  if (f.districtSlug) out.districtSlug = f.districtSlug;
  if (f.categorySlug) out.categorySlug = f.categorySlug;
  if (f.q) out.q = f.q;
  if (f.featured) out.featured = true;
  return out;
}