import { getSupabase, getCurrentUser } from './api/supabase.js';
import { getFavoriteIds, setLocalFavoriteUser } from './api/favorites.js';

const listeners = new Set();
const state = {
  user: null,
  profile: null,
  session: null,
  ready: false,
  favorites: [],
  favoritesLoaded: false,
  settings: {},
  settingsLoaded: false,
  supabaseConfigured: false,
};

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) fn(state);
}

export async function initState() {
  const sb = getSupabase();
  state.supabaseConfigured = Boolean(sb);

  if (sb) {
    sb.auth.onAuthStateChange((_event, session) => {
      state.session = session;
      state.user = session?.user || null;
      refreshProfile();
      refreshFavorites();
      emit();
    });
    const { user, session, profile } = await getCurrentUser();
    state.user = user;
    state.session = session;
    state.profile = profile;
    if (user?.email) setLocalFavoriteUser(user.email);
  } else {
    const demoName = localStorage.getItem('bdw:demo-name') || '';
    const demoEmail = localStorage.getItem('bdw:demo-email') || '';
    const demoRole = localStorage.getItem('bdw:demo-role') || 'user';
    state.profile = demoEmail ? { full_name: demoName, email: demoEmail, role: demoRole } : null;
    state.user = demoEmail ? { email: demoEmail, id: 'demo' } : null;
    if (demoEmail) setLocalFavoriteUser(demoEmail);
  }

  state.ready = true;
  emit();
  await refreshProfile();
  await refreshFavorites();
}

export async function refreshProfile() {
  const sb = getSupabase();
  if (sb && state.user) {
    const { data } = await sb.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
    state.profile = data || null;
  }
  emit();
  return state.profile;
}

export async function refreshFavorites() {
  const sb = getSupabase();
  if (sb && !state.user) {
    state.favorites = [];
    state.favoritesLoaded = true;
    emit();
    return;
  }
  try {
    const ids = await getFavoriteIds();
    state.favorites = ids;
    state.favoritesLoaded = true;
  } catch (e) {
    state.favorites = [];
    state.favoritesLoaded = true;
  }
  emit();
}

export function isFavorite(placeId) {
  return state.favorites.includes(placeId);
}

export function toggleFavoriteLocal(placeId) {
  const i = state.favorites.indexOf(placeId);
  if (i >= 0) state.favorites.splice(i, 1);
  else state.favorites.push(placeId);
  emit();
}

export async function loadSettings() {
  const mod = await import('./api/settings.js');
  try {
    state.settings = await mod.getSettings();
  } catch (e) {
    state.settings = {};
  }
  state.settingsLoaded = true;
  emit();
}

export function isAdmin() {
  return state.profile?.role === 'admin';
}

export function isLoggedIn() {
  return Boolean(state.user);
}

// Demo-mode auth helpers (used when Supabase is absent)
export function demoSignIn(email, name) {
  localStorage.setItem('bdw:demo-email', email);
  localStorage.setItem('bdw:demo-name', name || '');
  const role = localStorage.getItem('bdw:demo-role') || 'user';
  state.user = { email, id: 'demo' };
  state.profile = { full_name: name || '', email, role };
  setLocalFavoriteUser(email);
  emit();
}

export function demoSignedOut() {
  localStorage.removeItem('bdw:demo-email');
  localStorage.removeItem('bdw:demo-name');
  setLocalFavoriteUser(null);
  state.user = null;
  state.profile = null;
  state.favorites = [];
  emit();
}