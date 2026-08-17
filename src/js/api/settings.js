import { getSupabase } from './supabase.js';
import { config } from '../config.js';
import { slugify } from '../utils.js';
import * as local from './local.js';

const DEFAULT_SETTINGS = config.defaultSettings;

export async function getSettings() {
  const sb = getSupabase();
  if (!sb) return local.getSettings();
  const { data, error } = await sb.from('site_settings').select('*');
  if (error) throw error;
  const out = { ...DEFAULT_SETTINGS };
  for (const row of data || []) {
    try {
      out[row.key] = typeof row.value === 'string' ? row.value : row.value;
    } catch {
      out[row.key] = row.value;
    }
  }
  return out;
}

export async function getSetting(key, fallback = null) {
  const settings = await getSettings();
  return settings[key] ?? fallback;
}

export async function updateSetting(key, value) {
  const sb = getSupabase();
  if (!sb) return { key, value };
  const { error } = await sb
    .from('site_settings')
    .upsert({ key, value: typeof value === 'string' ? value : value }, { onConflict: 'key' });
  if (error) throw error;
  return { key, value };
}

export async function saveSettings(patch) {
  const sb = getSupabase();
  if (!sb) return patch;
  const rows = Object.entries(patch).map(([key, value]) => ({
    key,
    value: typeof value === 'string' ? value : value,
  }));
  const { error } = await sb.from('site_settings').upsert(rows, { onConflict: 'key' });
  if (error) throw error;
  return patch;
}

export function generateSlug(name, existing = []) {
  let base = slugify(name) || 'untitled';
  let candidate = base;
  let i = 2;
  while (existing.includes(candidate)) {
    candidate = `${base}-${i}`;
    i += 1;
  }
  return candidate;
}

export { DEFAULT_SETTINGS };