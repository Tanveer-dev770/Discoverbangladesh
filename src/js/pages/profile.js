import { publicLayout } from '../components/layout.js';
import { crumb, pageHero, sectionHead } from './shared.js';
import { placeCard } from '../components/cards.js';
import { getProfile, updateProfile } from '../api/users.js';
import { favoritePlaces } from '../api/favorites.js';
import { listReviews } from '../api/reviews.js';
import { getState, isLoggedIn, isAdmin, refreshProfile } from '../state.js';
import { getSupabase } from '../api/supabase.js';
import { navigate } from '../router.js';
import { href } from '../config.js';
import { setMeta } from '../seo.js';
import { toast } from '../components/toast.js';
import { escapeHtml } from '../utils.js';

export async function profilePage() {
  setMeta({ title: 'My Profile — Discover Bangladesh', description: 'Manage your profile and favorites.', routePath: '/profile' });

  if (!isLoggedIn()) {
    return publicLayout(`
      ${pageHero({ title: 'My Profile', crumb: crumb([{ label: 'Profile' }]) })}
      <section class="container">
        <div class="state">
          <div class="state__icon"><i data-lucide="User"></i></div>
          <h3>Sign in to view your profile</h3>
          <p>Save favorites, write reviews and plan trips with an account.</p>
          <div class="action-bar" style="justify-content:center">
            <a class="btn btn--primary" href="${href('/login')}">Sign in</a>
            <a class="btn btn--ghost" href="${href('/register')}">Create account</a>
          </div>
        </div>
      </section>`);
  }

  const state = getState();
  const profile = state.profile || (await getProfile());
  const [favorites, reviews] = await Promise.all([
    favoritePlaces(),
    listReviews({ placeId: undefined, status: 'approved' }).then((rows) => rows.filter((r) => r.user_id === state.user?.id).slice(0, 10)).catch(() => []),
  ]);

  const demo = !getSupabase();

  let content = pageHero({
    title: 'My Profile',
    crumb: crumb([{ label: 'Profile' }]),
    extra: isAdmin() ? `<a class="badge badge--accent" href="${href('/admin')}"><i data-lucide="Shield"></i> Admin panel</a>` : '',
  });

  content += `<section class="container profile-layout">
    <aside class="profile-card">
      <div class="profile-card__avatar">${escapeHtml(initials(profile))}</div>
      <h2>${escapeHtml(profile?.full_name || 'Traveler')}</h2>
      <p class="text-muted">${escapeHtml(profile?.email || '')}</p>
      ${profile?.role === 'admin' ? '<span class="badge badge--accent">Administrator</span>' : '<span class="badge">Traveller</span>'}
      <div class="profile-card__stats">
        <div><strong>${favorites.length}</strong><span>Favorites</span></div>
        <div><strong>${reviews.length}</strong><span>Reviews</span></div>
      </div>
    </aside>

    <div class="profile-main">
      <div class="profile-section">
        <h2 class="place-section__title">Edit Profile</h2>
        <form id="profile-form" novalidate>
          <label class="field">
            <span class="field__label">Full name</span>
            <div class="input-wrap"><i data-lucide="User"></i><input class="input" type="text" name="full_name" required value="${escapeHtml(profile?.full_name || '')}" /></div>
          </label>
          <label class="field">
            <span class="field__label">Bio</span>
            <textarea class="textarea" name="bio" rows="3" placeholder="Tell us about your travels…">${escapeHtml(profile?.bio || '')}</textarea>
          </label>
          <button class="btn btn--primary" type="submit">Save changes</button>
        </form>
      </div>

      <div class="profile-section">
        <h2 class="place-section__title">My Favorites <span>(${favorites.length})</span></h2>
        ${favorites.length
          ? `<div class="grid grid--places">${favorites.slice(0, 4).map((p) => placeCard(p)).join('')}</div>
             <p style="margin-top:16px;"><a class="btn btn--ghost" href="${href('/favorites')}">View all favorites <i data-lucide="ArrowRight"></i></a></p>`
          : `<p class="text-muted">No favorites yet — tap the heart on any destination.</p>`}
      </div>

      <div class="profile-section">
        <h2 class="place-section__title">My Reviews <span>(${reviews.length})</span></h2>
        ${reviews.length
          ? reviews.map((r) => `
              <div class="review">
                <div class="review__avatar">${escapeHtml(initials({ full_name: r.full_name || 'You' }))}</div>
                <div class="review__body">
                  <div class="review__head"><div><strong>${escapeHtml(r.title || 'Review')}</strong>${'★'.repeat(Math.max(0, Math.min(5, Number(r.rating) || 0)))}</div></div>
                  ${r.body ? `<p>${escapeHtml(r.body)}</p>` : ''}
                </div>
              </div>`).join('')
          : `<p class="text-muted">You haven't written any reviews yet.</p>`}
      </div>

      <div class="profile-section">
        <button class="btn btn--ghost" data-signout><i data-lucide="LogOut"></i> Sign out</button>
      </div>
    </div>
  </section>`;

  setTimeout(() => bindProfile(demo), 0);
  return publicLayout(content);
}

function initials(profile) {
  return (profile?.full_name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function bindProfile(demo) {
  const form = document.getElementById('profile-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await updateProfile({ full_name: form.full_name.value.trim(), bio: form.bio.value.trim() });
      await refreshProfile();
      toast('Profile updated', 'success');
      if (demo) {
        const { demoSignIn } = await import('../state.js');
        demoSignIn(getState().user?.email, form.full_name.value.trim());
      }
    } catch (err) {
      toast(err.message || 'Could not update profile.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  document.querySelector('[data-signout]')?.addEventListener('click', async () => {
    const sb = getSupabase();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    } else {
      const { demoSignedOut } = await import('../state.js');
      demoSignedOut();
    }
    toast('Signed out', 'success');
    navigate('/');
  });
}