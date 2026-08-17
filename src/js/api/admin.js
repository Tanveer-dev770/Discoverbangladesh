// Admin operations — full CRUD for places, divisions, districts, categories
// and storage-backed media. In demo mode these operate in-memory.
import { getSupabase } from './supabase.js';
import * as local from './local.js';
import { generateSlug } from './settings.js';
import { slugify } from '../utils.js';

function pickSlug(row) {
  return row.slug || slugify(row.name);
}

export async function createPlace(row) {
  const sb = getSupabase();
  const slug = pickSlug(row);
  if (!sb) return local.upsertPlace({ ...row, slug });
  const { data, error } = await sb.from('places').insert({ ...row, slug }).select('*').single();
  if (error) throw error;
  return data;
}

export async function updatePlace(id, row) {
  const sb = getSupabase();
  if (!sb) return local.upsertPlace({ ...row, id });
  const { data, error } = await sb.from('places').update(row).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

export async function deletePlace(id) {
  const sb = getSupabase();
  if (!sb) return local.deletePlace(id);
  const { error } = await sb.from('places').delete().eq('id', id);
  if (error) throw error;
  return true;
}

export async function setPlaceFlag(id, flag, value) {
  const patch = { [flag]: Boolean(value) };
  return updatePlace(id, patch);
}

export async function createDivision(row) {
  const sb = getSupabase();
  const slug = row.slug || slugify(row.name);
  if (!sb) return local.upsertDivision({ ...row, slug });
  const { data, error } = await sb.from('divisions').insert({ ...row, slug }).select('*').single();
  if (error) throw error;
  return data;
}

export async function updateDivision(id, row) {
  const sb = getSupabase();
  if (!sb) return local.upsertDivision({ ...row, id });
  const { data, error } = await sb.from('divisions').update(row).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteDivision(id) {
  const sb = getSupabase();
  if (!sb) return local.deleteDivision(id);
  const { error } = await sb.from('divisions').delete().eq('id', id);
  if (error) throw error;
  return true;
}

export async function createDistrict(row) {
  const sb = getSupabase();
  const slug = row.slug || slugify(row.name);
  if (!sb) return local.upsertDistrict({ ...row, slug });
  const { data, error } = await sb.from('districts').insert({ ...row, slug }).select('*').single();
  if (error) throw error;
  return data;
}

export async function updateDistrict(id, row) {
  const sb = getSupabase();
  if (!sb) return local.upsertDistrict({ ...row, id });
  const { data, error } = await sb.from('districts').update(row).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteDistrict(id) {
  const sb = getSupabase();
  if (!sb) return local.deleteDistrict(id);
  const { error } = await sb.from('districts').delete().eq('id', id);
  if (error) throw error;
  return true;
}

export async function createCategory(row) {
  const sb = getSupabase();
  const slug = row.slug || slugify(row.name);
  if (!sb) return local.upsertCategory({ ...row, slug });
  const { data, error } = await sb.from('categories').insert({ ...row, slug }).select('*').single();
  if (error) throw error;
  return data;
}

export async function updateCategory(id, row) {
  const sb = getSupabase();
  if (!sb) return local.upsertCategory({ ...row, id });
  const { data, error } = await sb.from('categories').update(row).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteCategory(id) {
  const sb = getSupabase();
  if (!sb) return local.deleteCategory(id);
  const { error } = await sb.from('categories').delete().eq('id', id);
  if (error) throw error;
  return true;
}

// ---- Media / storage ----
export async function uploadImage(file, folder = 'places') {
  const sb = getSupabase();
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  if (!sb) {
    // Demo mode: keep the file object; object URL is created on demand.
    return { path, url: URL.createObjectURL(file), file };
  }
  const { error } = await sb.storage.from('images').upload(path, file, { upsert: false });
  if (error) throw error;
  const { data } = sb.storage.from('images').getPublicUrl(path);
  return { path, url: data.publicUrl };
}

export async function deleteImage(path) {
  const sb = getSupabase();
  if (!sb) return true;
  const { error } = await sb.storage.from('images').remove([path]);
  if (error) throw error;
  return true;
}

export async function listMedia() {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.storage.from('images').list('', { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
  if (error) return [];
  return (data || [])
    .filter((f) => !f.id?.startsWith('folder'))
    .map((f) => {
      const { data: pub } = sb.storage.from('images').getPublicUrl(f.name);
      return { name: f.name, url: pub.publicUrl, created_at: f.created_at, metadata: f.metadata };
    });
}

export async function logAdmin(action, entityType, entityId, details) {
  const sb = getSupabase();
  if (!sb) return true;
  const { data: { user } } = await sb.auth.getSession();
  await sb
    .from('admin_logs')
    .insert({
      user_id: user?.id || null,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details: details || {},
    })
    .catch(() => {});
  return true;
}

export function nextSlug(name, existingSlugs = []) {
  return generateSlug(name, existingSlugs);
}