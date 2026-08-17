import { getSupabase, isSupabaseConfigured } from './supabase.js';
import * as local from './local.js';

export async function listDivisions() {
  const sb = getSupabase();
  if (!sb) return local.listDivisions();
  const { data, error } = await sb
    .from('divisions')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getDivision(slug) {
  const sb = getSupabase();
  if (!sb) return local.getDivision(slug);
  const { data, error } = await sb.from('divisions').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function getDivisionById(id) {
  const sb = getSupabase();
  if (!sb) return local.getDivisionById(id);
  const { data, error } = await sb.from('divisions').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function divisionStats(slug) {
  const sb = getSupabase();
  if (!sb) {
    const div = local.getDivision(slug);
    if (!div) return { places: 0, districts: 0 };
    const districts = local.listDistricts({ divisionId: div.id });
    const { count } = local.listPlaces({ divisionId: div.id, pageSize: 1 });
    return { places: count, districts: districts.length };
  }
  const div = await getDivision(slug);
  if (!div) return { places: 0, districts: 0 };
  const { count: districtCount } = await sb
    .from('districts')
    .select('*', { count: 'exact', head: true })
    .eq('division_id', div.id);
  const { count: placeCount } = await sb
    .from('places')
    .select('*', { count: 'exact', head: true })
    .eq('division_id', div.id)
    .eq('published', true);
  return { places: placeCount || 0, districts: districtCount || 0 };
}

export const isConfigured = () => isSupabaseConfigured();