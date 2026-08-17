import { createClient } from '@supabase/supabase-js';
import { config, isSupabaseConfigured } from '../config.js';

export { isSupabaseConfigured };

let _client = null;

export function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (_client) return _client;
  _client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return _client;
}

export function getCurrentUser() {
  const sb = getSupabase();
  if (!sb) return { user: null, session: null, profile: null };
  return sb.auth.getSession().then(async ({ data }) => {
    const session = data.session;
    if (!session) return { user: null, session: null, profile: null };
    const user = session.user;
    const { data: profile } = await sb
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    return { user, session, profile };
  });
}

export async function isAdminUser() {
  const { profile } = await getCurrentUser();
  return profile?.role === 'admin';
}

export async function signInWithEmail(email, password) {
  const sb = getSupabase();
  return sb.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail(email, password, fullName) {
  const sb = getSupabase();
  return sb.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });
}

export async function signOut() {
  const sb = getSupabase();
  return sb.auth.signOut();
}

export async function resetPassword(email) {
  const sb = getSupabase();
  return sb.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/profile',
  });
}