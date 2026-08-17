import { getSupabase } from './supabase.js';
import * as local from './local.js';
import { flattenPlace } from './helpers.js';

const PLACE_SELECT = '*, divisions(slug, name, bn_name), districts(slug, name, bn_name), categories(slug, name, bn_name, icon)';

function buildPlaceQuery(sb, filters) {
  let q = sb
    .from('places')
    .select(PLACE_SELECT, { count: 'exact' })
    .eq('published', true);
  if (filters.divisionSlug) q = q.eq('divisions.slug', filters.divisionSlug);
  if (filters.districtSlug) q = q.eq('districts.slug', filters.districtSlug);
  if (filters.categorySlug) q = q.eq('categories.slug', filters.categorySlug);
  if (filters.divisionId) q = q.eq('division_id', filters.divisionId);
  if (filters.districtId) q = q.eq('district_id', filters.districtId);
  if (filters.categoryId) q = q.eq('category_id', filters.categoryId);
  if (filters.featured) q = q.eq('featured', true);
  if (filters.q) {
    q = q.or(
      `name.ilike.%${filters.q}%,bn_name.ilike.%${filters.q}%,short_description.ilike.%${filters.q}%,description.ilike.%${filters.q}%`
    );
  }
  return q;
}

function applySort(sb, q, sort) {
  switch (sort) {
    case 'popular': return q.order('views', { ascending: false });
    case 'az': return q.order('name', { ascending: true });
    case 'newest': return q.order('created_at', { ascending: false });
    default: return q.order('featured', { ascending: false }).order('views', { ascending: false });
  }
}

export async function listPlaces(filters = {}) {
  const sb = getSupabase();
  if (!sb) return local.listPlaces(filters);
  const page = Math.max(1, Number(filters.page) || 1);
  const pageSize = filters.pageSize || 12;
  let q = applySort(sb, buildPlaceQuery(sb, filters), filters.sort);
  const { data, error, count } = await q.range((page - 1) * pageSize, page * pageSize - 1);
  if (error) throw error;
  return { data: (data || []).map(flattenPlace), count: count || 0 };
}

export async function getPlace(slug) {
  const sb = getSupabase();
  if (!sb) return local.getPlace(slug);
  const { data, error } = await sb.from('places').select(PLACE_SELECT).eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data ? flattenPlace(data) : null;
}

export async function getPlaceById(id) {
  const sb = getSupabase();
  if (!sb) return local.getPlaceById(id);
  const { data, error } = await sb.from('places').select(PLACE_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? flattenPlace(data) : null;
}

export async function nearbyPlaces(place, limit = 4) {
  const sb = getSupabase();
  if (!sb || !place) return local.nearbyPlaces(place, limit);
  const { data, error } = await sb
    .from('places')
    .select(PLACE_SELECT)
    .eq('district_id', place.district_id)
    .eq('published', true)
    .neq('id', place.id)
    .limit(limit);
  if (error) throw error;
  return (data || []).map(flattenPlace);
}

export async function relatedPlaces(place, limit = 4) {
  const sb = getSupabase();
  if (!sb || !place) return local.relatedPlaces(place, limit);
  const { data, error } = await sb
    .from('places')
    .select(PLACE_SELECT)
    .eq('category_id', place.category_id)
    .eq('published', true)
    .neq('id', place.id)
    .limit(limit);
  if (error) throw error;
  return (data || []).map(flattenPlace);
}

export async function searchAll(q, limit = 5) {
  const sb = getSupabase();
  if (!sb) return local.searchAll(q, limit);
  const needle = `%${q}%`;
  const [placesRes, districtsRes, divisionsRes, categoriesRes] = await Promise.all([
    sb.from('places').select('id, slug, name, bn_name, short_description, cover_image, districts(name), divisions(name), categories(name)').eq('published', true).or(`name.ilike.${needle},bn_name.ilike.${needle}`).limit(limit),
    sb.from('districts').select('id, slug, name, bn_name, divisions(name)').or(`name.ilike.${needle},bn_name.ilike.${needle}`).limit(limit),
    sb.from('divisions').select('id, slug, name, bn_name').or(`name.ilike.${needle},bn_name.ilike.${needle}`).limit(limit),
    sb.from('categories').select('id, slug, name, bn_name').or(`name.ilike.${needle},bn_name.ilike.${needle}`).limit(limit),
  ]);
  const clean = (rows) => (rows || []).map((r) => {
    const d = r.districts || {};
    const div = r.divisions || {};
    const c = r.categories || {};
    return { ...r, district_name: d.name || '', division_name: div.name || '', category_name: c.name || '' };
  });
  return {
    places: clean(placesRes.data),
    districts: clean(districtsRes.data),
    divisions: clean(divisionsRes.data),
    categories: clean(categoriesRes.data),
  };
}

export async function incrementViews(slug) {
  const sb = getSupabase();
  if (!sb) return local.incrementViews(slug);
  await sb.rpc('increment_place_views', { p_slug: slug }).catch(() => {});
}

// ---- Admin listing (includes drafts) ----
export async function adminListPlaces(filters = {}) {
  const sb = getSupabase();
  const page = Math.max(1, Number(filters.page) || 1);
  const pageSize = filters.pageSize || 25;
  if (!sb) {
    const rows = local.listPlaces({ pageSize: 1, publishedOnly: true }).data.length
      ? local.listPlaces({ page: page, pageSize, q: filters.q, sort: 'newest' })
      : { data: [], count: 0 };
    return rows;
  }
  let q = sb.from('places').select(PLACE_SELECT, { count: 'exact' });
  if (filters.q) {
    q = q.or(`name.ilike.%${filters.q}%,bn_name.ilike.%${filters.q}%,short_description.ilike.%${filters.q}%`);
  }
  if (filters.published === 'true') q = q.eq('published', true);
  else if (filters.published === 'false') q = q.eq('published', false);
  const { data, error, count } = await q.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  if (error) throw error;
  return { data: (data || []).map(flattenPlace), count: count || 0 };
}