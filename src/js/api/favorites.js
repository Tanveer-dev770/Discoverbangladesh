import { getSupabase } from './supabase.js';
import { getCurrentUser } from './supabase.js';

const LOCAL_KEY = 'bdw:favorites';
const LOCAL_FAVUSER_KEY = 'bdw:fav-user';

function localKey() {
  return `bdw:favs:${localStorage.getItem(LOCAL_FAVUSER_KEY) || 'anon'}`;
}

function localFavorites() {
  try {
    return JSON.parse(localStorage.getItem(localKey()) || '[]');
  } catch {
    return [];
  }
}

function saveLocal(ids) {
  localStorage.setItem(localKey(), JSON.stringify([...new Set(ids)]));
}

// Sets the "current demo identity" used for local-mode favorites.
export function setLocalFavoriteUser(email) {
  localStorage.setItem(LOCAL_FAVUSER_KEY, email || 'anon');
}

export async function getFavoriteIds() {
  const sb = getSupabase();
  if (!sb) return localFavorites();
  const { user } = await getCurrentUser();
  if (!user) return [];
  const { data, error } = await sb.from('favorites').select('place_id').eq('user_id', user.id);
  if (error) throw error;
  return (data || []).map((f) => f.place_id);
}

export async function isFavorite(placeId) {
  const ids = await getFavoriteIds();
  return ids.includes(placeId);
}

export async function toggleFavorite(placeId) {
  const sb = getSupabase();
  const { user } = await getCurrentUser();
  if (!sb || !user) {
    const ids = localFavorites();
    const next = ids.includes(placeId) ? ids.filter((i) => i !== placeId) : [...ids, placeId];
    saveLocal(next);
    return { added: next.includes(placeId), local: true };
  }
  const existing = await isFavorite(placeId);
  if (existing) {
    const { error } = await sb.from('favorites').delete().eq('user_id', user.id).eq('place_id', placeId);
    if (error) throw error;
    return { added: false };
  }
  const { error } = await sb.from('favorites').insert({ user_id: user.id, place_id: placeId });
  if (error) throw error;
  return { added: true };
}

export async function favoritePlaces() {
  const sb = getSupabase();
  const ids = await getFavoriteIds();
  if (!sb) {
    const local = await import('./local.js');
    return ids.map((id) => local.getPlaceById(id)).filter(Boolean);
  }
  if (!ids.length) return [];
  const { data, error } = await sb
    .from('places')
    .select('*, divisions(slug, name, bn_name), districts(slug, name, bn_name), categories(slug, name, bn_name, icon)')
    .in('id', ids)
    .eq('published', true);
  if (error) throw error;
  const { flattenPlace } = await import('./helpers.js');
  return (data || []).map(flattenPlace);
}