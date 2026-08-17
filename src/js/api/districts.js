import { getSupabase } from './supabase.js';
import * as local from './local.js';
import { flattenDistrict } from './helpers.js';

export async function listDistricts({ divisionId, divisionSlug, q } = {}) {
  const sb = getSupabase();
  if (!sb) return local.listDistricts({ divisionId, q });
  let query = sb
    .from('districts')
    .select('*, divisions(slug, name, bn_name)')
    .order('sort_order', { ascending: true });
  if (divisionId) query = query.eq('division_id', divisionId);
  if (divisionSlug) query = query.eq('divisions.slug', divisionSlug);
  if (q) {
    query = query.or(`name.ilike.%${q}%,bn_name.ilike.%${q}%`);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(flattenDistrict);
}

export async function getDistrict(slug) {
  const sb = getSupabase();
  if (!sb) return local.getDistrict(slug);
  const { data, error } = await sb
    .from('districts')
    .select('*, divisions(slug, name, bn_name)')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data ? flattenDistrict(data) : null;
}

export async function getDistrictById(id) {
  const sb = getSupabase();
  if (!sb) return local.getDistrictById(id);
  const { data, error } = await sb
    .from('districts')
    .select('*, divisions(slug, name, bn_name)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? flattenDistrict(data) : null;
}

export async function districtStats(districtId) {
  const sb = getSupabase();
  if (!sb) {
    const { count } = local.listPlaces({ districtId, pageSize: 1 });
    return { places: count };
  }
  const { count } = await sb
    .from('places')
    .select('*', { count: 'exact', head: true })
    .eq('district_id', districtId)
    .eq('published', true);
  return { places: count || 0 };
}