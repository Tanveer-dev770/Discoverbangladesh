import { getSupabase } from './supabase.js';

export async function getProfile() {
  const sb = getSupabase();
  if (!sb) {
    const name = localStorage.getItem('bdw:demo-name') || '';
    const email = localStorage.getItem('bdw:demo-email') || '';
    return { full_name: name, email, role: 'user', avatar_url: null };
  }
  const { data: { user } } = await sb.auth.getSession();
  if (!user) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function updateProfile(patch) {
  const sb = getSupabase();
  if (!sb) {
    if (patch.full_name) localStorage.setItem('bdw:demo-name', patch.full_name);
    return { ...(await getProfile()), ...patch };
  }
  const { data: { user } } = await sb.auth.getSession();
  if (!user) throw new Error('Not signed in');
  const { data, error } = await sb
    .from('profiles')
    .update(patch)
    .eq('id', user.id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function listProfiles() {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateProfileRole(id, role) {
  const sb = getSupabase();
  if (!sb) return { id, role };
  const { data, error } = await sb.from('profiles').update({ role }).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

export async function countProfiles() {
  const sb = getSupabase();
  if (!sb) return 0;
  const { count, error } = await sb.from('profiles').select('*', { count: 'exact', head: true });
  if (error) throw error;
  return count || 0;
}