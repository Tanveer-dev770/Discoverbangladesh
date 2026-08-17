import { getSupabase } from './supabase.js';
import * as local from './local.js';

export async function listCategories() {
  const sb = getSupabase();
  if (!sb) return local.listCategories();
  const { data, error } = await sb.from('categories').select('*').order('sort_order', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getCategory(slug) {
  const sb = getSupabase();
  if (!sb) return local.getCategory(slug);
  const { data, error } = await sb.from('categories').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function getCategoryById(id) {
  const sb = getSupabase();
  if (!sb) return local.getCategoryById(id);
  const { data, error } = await sb.from('categories').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function categoryStats(categoryId) {
  const sb = getSupabase();
  if (!sb) {
    const { count } = local.listPlaces({ categoryId, pageSize: 1 });
    return { places: count };
  }
  const { count } = await sb
    .from('places')
    .select('*', { count: 'exact', head: true })
    .eq('category_id', categoryId)
    .eq('published', true);
  return { places: count || 0 };
}