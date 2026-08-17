import { getSupabase } from './supabase.js';
import { getCurrentUser } from './supabase.js';

const LOCAL_KEY = 'bdw:reviews';

function localReviews() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocal(reviews) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(reviews));
}

export async function listReviews({ placeId, status } = {}) {
  const sb = getSupabase();
  if (!sb) {
    let rows = localReviews();
    if (placeId) rows = rows.filter((r) => r.place_id === placeId);
    if (status && status !== 'all') rows = rows.filter((r) => r.status === status);
    return rows;
  }
  let q = sb
    .from('reviews')
    .select('*, profiles(full_name, avatar_url)')
    .order('created_at', { ascending: false });
  if (placeId) q = q.eq('place_id', placeId);
  if (status && status !== 'all') q = q.eq('status', status);
  else if (!status) q = q.eq('status', 'approved');
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map((r) => {
    const p = r.profiles || {};
    return { ...r, full_name: p.full_name || 'Traveler', avatar_url: p.avatar_url };
  });
}

export async function createReview({ place_id, rating, title, body }) {
  const sb = getSupabase();
  const { user, profile } = await getCurrentUser();
  if (!user) throw new Error('Sign in to write a review');
  if (!sb) {
    const rows = localReviews();
    rows.unshift({
      id: `rev-${Date.now()}`,
      place_id,
      rating: Number(rating),
      title,
      body,
      status: 'approved',
      created_at: new Date().toISOString(),
      full_name: profile?.full_name || 'You',
    });
    saveLocal(rows);
    return rows[0];
  }
  const { data, error } = await sb
    .from('reviews')
    .insert({ place_id, user_id: user.id, rating: Number(rating), title, body, status: 'approved' })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateReviewStatus(id, status) {
  const sb = getSupabase();
  if (!sb) return { id, status };
  const { data, error } = await sb
    .from('reviews')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteReview(id) {
  const sb = getSupabase();
  if (!sb) {
    saveLocal(localReviews().filter((r) => r.id !== id));
    return true;
  }
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) throw error;
  return true;
}