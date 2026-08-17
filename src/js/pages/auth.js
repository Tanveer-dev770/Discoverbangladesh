import { publicLayout } from '../components/layout.js';
import { getSupabase, signInWithEmail, signUpWithEmail, resetPassword } from '../api/supabase.js';
import { demoSignIn } from '../state.js';
import { navigate } from '../router.js';
import { href } from '../config.js';
import { setMeta } from '../seo.js';
import { toast } from '../components/toast.js';
import { escapeHtml } from '../utils.js';

export function loginPage() {
  setMeta({ title: 'Sign In — Discover Bangladesh', description: 'Sign in to save favorite places.', routePath: '/login' });
  const demo = !getSupabase();

  const html = `
    <div class="auth">
      <div class="auth__card">
        <div class="auth__head">
          <span class="brand__mark">ড</span>
          <h1>Welcome back</h1>
          <p class="text-muted">Sign in to continue your journey.</p>
        </div>
        <form id="auth-form" novalidate>
          <label class="field">
            <span class="field__label">Email</span>
            <div class="input-wrap"><i data-lucide="Mail"></i><input class="input" type="email" name="email" required placeholder="you@example.com" /></div>
          </label>
          <label class="field">
            <span class="field__label">Password</span>
            <div class="input-wrap"><i data-lucide="Lock"></i><input class="input" type="password" name="password" required minlength="6" placeholder="••••••••" /></div>
          </label>
          <button class="btn btn--primary btn--block btn--lg" type="submit">Sign in</button>
        </form>
        <div class="auth__alt">
          <a href="${href('/forgot-password')}" class="auth__link">Forgot password?</a>
        </div>
        ${demo ? `
          <div class="auth__demo">
            <p>No account database configured — sign in with any demo identity to try the site.</p>
            <button class="btn btn--surface btn--block" data-demo-login>Continue in demo mode</button>
          </div>` : ''}
        <p class="auth__switch">New to Discover Bangladesh? <a href="${href('/register')}">Create an account</a></p>
      </div>
    </div>`;

  setTimeout(() => {
    bindForm(false);
    if (demo) bindDemo();
  }, 0);

  return publicLayout(html);
}

export function registerPage() {
  setMeta({ title: 'Create Account — Discover Bangladesh', description: 'Join Discover Bangladesh.', routePath: '/register' });
  const demo = !getSupabase();

  const html = `
    <div class="auth">
      <div class="auth__card">
        <div class="auth__head">
          <span class="brand__mark">ড</span>
          <h1>Create your account</h1>
          <p class="text-muted">Save favorites, plan trips, share reviews.</p>
        </div>
        <form id="auth-form" novalidate>
          <label class="field">
            <span class="field__label">Full name</span>
            <div class="input-wrap"><i data-lucide="User"></i><input class="input" type="text" name="full_name" required placeholder="Your name" /></div>
          </label>
          <label class="field">
            <span class="field__label">Email</span>
            <div class="input-wrap"><i data-lucide="Mail"></i><input class="input" type="email" name="email" required placeholder="you@example.com" /></div>
          </label>
          <label class="field">
            <span class="field__label">Password</span>
            <div class="input-wrap"><i data-lucide="Lock"></i><input class="input" type="password" name="password" required minlength="6" placeholder="At least 6 characters" /></div>
          </label>
          <button class="btn btn--primary btn--block btn--lg" type="submit">Create account</button>
        </form>
        ${demo ? `
          <div class="auth__demo">
            <p>No account database configured — you can create a demo account stored in this browser.</p>
            <button class="btn btn--surface btn--block" data-demo-login>Use demo account</button>
          </div>` : ''}
        <p class="auth__switch">Already have an account? <a href="${href('/login')}">Sign in</a></p>
      </div>
    </div>`;

  setTimeout(() => {
    bindForm(true);
    if (demo) bindDemo();
  }, 0);

  return publicLayout(html);
}

export function forgotPasswordPage() {
  setMeta({ title: 'Reset Password — Discover Bangladesh', description: 'Reset your password.', routePath: '/forgot-password' });
  const demo = !getSupabase();
  const html = `
    <div class="auth">
      <div class="auth__card">
        <div class="auth__head">
          <span class="brand__mark">ড</span>
          <h1>Reset your password</h1>
          <p class="text-muted">Enter your email and we'll send a reset link.</p>
        </div>
        ${demo
          ? `<p class="auth__demo"><p>Demo mode: password reset is not available without Supabase.</p><a class="btn btn--surface btn--block" href="${href('/login')}">Back to sign in</a></p>`
          : `<form id="forgot-form" novalidate>
              <label class="field">
                <span class="field__label">Email</span>
                <div class="input-wrap"><i data-lucide="Mail"></i><input class="input" type="email" name="email" required placeholder="you@example.com" /></div>
              </label>
              <button class="btn btn--primary btn--block btn--lg" type="submit">Send reset link</button>
            </form>`}
        <p class="auth__switch">Remembered it? <a href="${href('/login')}">Sign in</a></p>
      </div>
    </div>`;

  setTimeout(() => {
    const form = document.getElementById('forgot-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.email.value.trim();
      try {
        await resetPassword(email);
        toast('Reset link sent — check your inbox.', 'success');
      } catch (err) {
        toast(err.message || 'Could not send reset link.', 'error');
      }
    });
  }, 0);

  return publicLayout(html);
}

function bindForm(isRegister) {
  const form = document.getElementById('auth-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      if (isRegister) {
        const { error } = await signUpWithEmail(form.email.value.trim(), form.password.value, form.full_name.value.trim());
        if (error) throw error;
        toast('Account created! Check your email to confirm.', 'success');
        navigate('/profile');
      } else {
        const { error } = await signInWithEmail(form.email.value.trim(), form.password.value);
        if (error) throw error;
        toast('Welcome back!', 'success');
        navigate('/profile');
      }
    } catch (err) {
      toast(err.message || 'Something went wrong. Please try again.', 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

function bindDemo() {
  document.querySelectorAll('[data-demo-login]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = (document.querySelector('#auth-form [name="full_name"]')?.value || 'Demo Traveller').trim();
      const email = (document.querySelector('#auth-form [name="email"]')?.value || `traveller${Math.floor(Math.random() * 10000)}@demo.dev`).trim();
      demoSignIn(email, name);
      toast('Signed in as demo traveller', 'success');
      navigate('/profile');
    });
  });
}