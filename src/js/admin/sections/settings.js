import { getSettings, saveSettings, updateSetting } from '../../api/settings.js';
import { getState, isAdmin, loadSettings } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';

export async function settingsSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const settings = await getSettings();
    const social = settings.social || {};
    const sections = settings.homepage_sections || {};
    const toggles = ['featured', 'divisions', 'districts', 'experiences', 'nature', 'historical', 'beaches', 'hills', 'weekend', 'inspiration', 'guide'];

    main.innerHTML = `
      <form id="settings-form" class="admin-form">
        <h3 class="form-section-title">Branding</h3>
        <div class="grid-form">
          <div class="field"><label class="field__label">Site name</label><input class="input" name="site_name" value="${esc(settings.site_name || '')}" /></div>
          <div class="field"><label class="field__label">Contact email</label><input class="input" name="contact_email" type="email" value="${esc(settings.contact_email || '')}" /></div>
          <div class="field field--full"><label class="field__label">Hero title</label><input class="input" name="hero_title" value="${esc(settings.hero_title || '')}" /></div>
          <div class="field field--full"><label class="field__label">Hero subtitle</label><textarea class="textarea" name="hero_subtitle" rows="2">${esc(settings.hero_subtitle || '')}</textarea></div>
          <div class="field field--full"><label class="field__label">Footer text</label><textarea class="textarea" name="footer_text" rows="2">${esc(settings.footer_text || '')}</textarea></div>
        </div>

        <h3 class="form-section-title">Social links</h3>
        <div class="grid-form">
          <div class="field"><label class="field__label">Facebook</label><input class="input" name="social_facebook" type="url" value="${esc(social.facebook || '')}" /></div>
          <div class="field"><label class="field__label">Instagram</label><input class="input" name="social_instagram" type="url" value="${esc(social.instagram || '')}" /></div>
          <div class="field"><label class="field__label">Twitter / X</label><input class="input" name="social_twitter" type="url" value="${esc(social.twitter || '')}" /></div>
          <div class="field"><label class="field__label">YouTube</label><input class="input" name="social_youtube" type="url" value="${esc(social.youtube || '')}" /></div>
        </div>

        <h3 class="form-section-title">Homepage sections</h3>
        <div class="grid-form">
          ${toggles.map((t) => `
            <label class="switch"><input type="checkbox" name="section_${t}" ${sections[t] !== false ? 'checked' : ''} /><span>${cap(t)}</span></label>`).join('')}
        </div>

        <div class="form-actions">
          <button type="submit" class="btn btn--primary">Save settings</button>
        </div>
      </form>
    `;
    refreshIcons();

    const form = main.querySelector('#settings-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const homepage_sections = {};
        for (const t of toggles) homepage_sections[t] = form[`section_${t}`].checked;

        const patch = {
          site_name: form.site_name.value.trim(),
          contact_email: form.contact_email.value.trim(),
          hero_title: form.hero_title.value.trim(),
          hero_subtitle: form.hero_subtitle.value.trim(),
          footer_text: form.footer_text.value.trim(),
          social: {
            facebook: form.social_facebook.value.trim(),
            instagram: form.social_instagram.value.trim(),
            twitter: form.social_twitter.value.trim(),
            youtube: form.social_youtube.value.trim(),
          },
          homepage_sections,
        };
        await saveSettings(patch);
        await loadSettings();
        toast('Settings saved', 'success');
      } catch (err) {
        toast(err.message || 'Could not save settings', 'error');
      } finally {
        btn.disabled = false;
      }
    });
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load settings', err.message);
  }
}

function cap(s) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}