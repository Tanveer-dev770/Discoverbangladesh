import { getSupabase } from '../../api/supabase.js';
import { listDivisions } from '../../api/divisions.js';
import { listDistricts } from '../../api/districts.js';
import { listCategories } from '../../api/categories.js';
import { getPlace } from '../../api/places.js';
import { createPlace, updatePlace, deletePlace, uploadImage, logAdmin, nextSlug } from '../../api/admin.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { confirmDialog } from '../../components/modal.js';
import { errorBox } from '../bootstrap.js';
import { href } from '../../config.js';
import { slugify } from '../../utils.js';

const TRANSPORT_MODES = ['bus', 'train', 'air', 'boat', 'local'];

export async function placeFormSection(main, editSlugOrId) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }

  let place = null;
  let existingSlugs = [];
  if (editSlugOrId) {
    try {
      place = await getPlace(editSlugOrId);
      if (!place) {
        const byId = (await import('../../api/places.js')).getPlaceById(editSlugOrId);
        place = await byId;
      }
    } catch (e) {
      console.error(e);
    }
    if (!place) {
      main.innerHTML = errorBox('Place not found', `Could not load "${editSlugOrId}".`);
      return;
    }
  }

  const [divisions, districts, categories] = await Promise.all([
    listDivisions(),
    listDistricts({}),
    listCategories(),
  ]);

  existingSlugs = (await listAllSlugs()).filter((s) => s !== place?.slug);

  const d = place || {};
  const transport = d.transportation || {};

  main.innerHTML = `
    <div class="admin-panel">
      <div class="admin-panel__head">
        <h2>${place ? `Edit: ${esc(d.name)}` : 'Add new destination'}</h2>
        <a class="btn btn--ghost btn--sm" href="${href('/admin/places')}"><i data-lucide="ArrowLeft"></i> Back to list</a>
      </div>
      <div class="admin-panel__body">
        <form id="place-form" class="admin-form">
          <h3 class="form-section-title">Basic info</h3>
          <div class="grid-form">
            ${fieldText('name', 'Name (English)', d.name, true)}
            ${fieldText('bn_name', 'Name (বাংলা)', d.bn_name)}
            ${fieldSelect('division_id', 'Division', divisions, 'id', 'name', d.division_id, true)}
            ${fieldSelect('district_id', 'District', districts, 'id', 'name', d.district_id, true, { division_id: 'division_id' })}
            ${fieldSelect('category_id', 'Experience', categories, 'id', 'name', d.category_id, true)}
            ${fieldText('slug', 'Slug (URL)', d.slug, false, 'auto-generated from name')}
            ${fieldText('address', 'Address', d.address)}
            ${fieldNumber('latitude', 'Latitude', d.latitude)}
            ${fieldNumber('longitude', 'Longitude', d.longitude)}
          </div>

          <div class="grid-form">
            ${fieldTextarea('short_description', 'Short description (card)', d.short_description, true, 2)}
            ${fieldTextarea('description', 'Full description', d.description, true, 8, true)}
          </div>

          <h3 class="form-section-title">Practical info</h3>
          <div class="grid-form">
            ${fieldText('best_time_to_visit', 'Best time to visit', d.best_time_to_visit)}
            ${fieldText('recommended_duration', 'Recommended duration', d.recommended_duration)}
            ${fieldText('estimated_budget', 'Estimated budget', d.estimated_budget)}
            ${fieldText('entry_fee', 'Entry fee', d.entry_fee)}
            ${fieldText('opening_hours', 'Opening hours', d.opening_hours)}
            ${fieldTextarea('travel_tips', 'Travel tips', d.travel_tips, false, 2)}
          </div>

          <h3 class="form-section-title">Transportation</h3>
          <div class="grid-form">
            ${TRANSPORT_MODES.map((m) => fieldTextarea(`transport_${m}`, cap(m) + ' transport', transport[m], false, 2)).join('')}
          </div>

          <h3 class="form-section-title">Stay & food</h3>
          <div class="grid-form">
            ${fieldTextarea('accommodation_info', 'Accommodation', d.accommodation_info, false, 2)}
            ${fieldTextarea('food_info', 'Food', d.food_info, false, 2)}
          </div>

          <h3 class="form-section-title">Safety & accessibility</h3>
          <div class="grid-form">
            ${fieldTextarea('safety_information', 'Safety information', d.safety_information, false, 2)}
            ${fieldTextarea('accessibility', 'Accessibility', d.accessibility, false, 2)}
          </div>

          <h3 class="form-section-title">Things to do</h3>
          <div class="things-editor">
            <div id="things-list">
              ${(d.things_to_do || []).length ? d.things_to_do.map((t, i) => thingRow(t, i)).join('') : thingRow('', 0)}
            </div>
            <button type="button" class="btn btn--ghost btn--sm" id="add-thing"><i data-lucide="Plus"></i> Add activity</button>
          </div>

          <h3 class="form-section-title">Cover image</h3>
          <div class="cover-upload">
            <div id="cover-preview">
              ${d.cover_image ? `<img src="${esc(d.cover_image)}" alt="Current cover" />` : ''}
            </div>
            <input type="file" id="cover-file" accept="image/*" />
            <input type="hidden" id="cover-hidden" value="${esc(d.cover_image || '')}" />
          </div>

          <div class="form-actions">
            <label class="switch">
              <input type="checkbox" id="published" ${d.published !== false ? 'checked' : ''} />
              <span>Published</span>
            </label>
            <label class="switch">
              <input type="checkbox" id="featured" ${d.featured ? 'checked' : ''} />
              <span>Featured</span>
            </label>
            <span style="flex:1"></span>
            <button type="button" class="btn btn--ghost" data-cancel>Cancel</button>
            ${place ? `<button type="button" class="btn btn--accent" data-delete>Delete</button>` : ''}
            <button type="submit" class="btn btn--primary">${place ? 'Save changes' : 'Create place'}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  refreshIcons();
  bindForm(main, { place, districts, existingSlugs });
}

async function listAllSlugs() {
  const sb = getSupabase();
  if (!sb) {
    const local = await import('../../api/local.js');
    return local.listPlaces({ pageSize: 999, publishedOnly: true }).data.map((p) => p.slug);
  }
  const { data, error } = await sb.from('places').select('slug');
  if (error) return [];
  return (data || []).map((p) => p.slug);
}

function bindForm(main, { place, districts, existingSlugs }) {
  const form = document.getElementById('place-form');
  const nameInput = form.name;

  // auto-slug when empty
  nameInput.addEventListener('input', () => {
    const slug = form.slug;
    if (!slug.dataset.touched) {
      slug.value = slugify(nameInput.value);
    }
  });
  form.slug.addEventListener('input', () => {
    form.slug.dataset.touched = '1';
  });

  // district options depend on division
  const divisionSelect = form.division_id;
  const districtSelect = form.district_id;
  const allDistricts = districts;
  const filterDistricts = () => {
    const divId = divisionSelect.value;
    const opts = divId ? allDistricts.filter((dd) => dd.division_id === divId) : allDistricts;
    const current = districtSelect.dataset.keep || place?.district_id;
    districtSelect.innerHTML = `<option value="">Select district</option>` +
      opts.map((dd) => `<option value="${esc(dd.id)}" ${current === dd.id ? 'selected' : ''}>${esc(dd.name)}</option>`).join('');
    districtSelect.dataset.keep = '';
  };
  divisionSelect.addEventListener('change', filterDistricts);
  if (place?.district_id) districtSelect.dataset.keep = place.district_id;
  filterDistricts();

  // things to do
  const thingsList = document.getElementById('things-list');
  document.getElementById('add-thing').addEventListener('click', () => {
    thingsList.insertAdjacentHTML('beforeend', thingRow('', thingsList.children.length));
  });
  thingsList.addEventListener('click', (e) => {
    if (e.target.closest('[data-remove-thing]')) {
      const item = e.target.closest('.thing-row');
      if (thingsList.children.length > 1) item.remove();
      else item.querySelector('input').value = '';
    }
  });

  // cover upload
  const coverFile = document.getElementById('cover-file');
  const coverHidden = document.getElementById('cover-hidden');
  const coverPreview = document.getElementById('cover-preview');
  coverFile?.addEventListener('change', async () => {
    const file = coverFile.files[0];
    if (!file) return;
    try {
      const { url } = await uploadImage(file, 'places');
      coverHidden.value = url;
      coverPreview.innerHTML = `<img src="${esc(url)}" alt="Cover preview" />`;
      toast('Cover uploaded', 'success');
    } catch (err) {
      toast(err.message || 'Upload failed', 'error');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;

    const transportation = {};
    for (const m of TRANSPORT_MODES) {
      const v = form[`transport_${m}`]?.value?.trim();
      if (v) transportation[m] = v;
    }

    const things = [...thingsList.querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean);

    let slug = form.slug.value.trim() || slugify(form.name.value);
    if (existingSlugs.includes(slug) && slug !== place?.slug) {
      toast('This slug is already taken. Try another.', 'error');
      btn.disabled = false;
      return;
    }

    const payload = {
      name: form.name.value.trim(),
      bn_name: form.bn_name.value.trim(),
      slug,
      short_description: form.short_description.value.trim(),
      description: form.description.value.trim(),
      division_id: form.division_id.value || null,
      district_id: form.district_id.value || null,
      category_id: form.category_id.value || null,
      address: form.address.value.trim(),
      latitude: form.latitude.value ? Number(form.latitude.value) : null,
      longitude: form.longitude.value ? Number(form.longitude.value) : null,
      best_time_to_visit: form.best_time_to_visit.value.trim(),
      recommended_duration: form.recommended_duration.value.trim(),
      estimated_budget: form.estimated_budget.value.trim(),
      entry_fee: form.entry_fee.value.trim(),
      opening_hours: form.opening_hours.value.trim(),
      travel_tips: form.travel_tips.value.trim(),
      accommodation_info: form.accommodation_info.value.trim(),
      food_info: form.food_info.value.trim(),
      safety_information: form.safety_information.value.trim(),
      accessibility: form.accessibility.value.trim(),
      transportation,
      things_to_do: things,
      cover_image: coverHidden.value || null,
      published: document.getElementById('published').checked,
      featured: document.getElementById('featured').checked,
    };

    try {
      if (place) {
        await updatePlace(place.id, payload);
        logAdmin('update', 'place', place.id, { name: payload.name });
        toast('Place updated', 'success');
      } else {
        const created = await createPlace(payload);
        logAdmin('create', 'place', created.id, { name: payload.name });
        toast('Place created', 'success');
      }
      setTimeout(() => { window.location.href = href('/admin/places'); }, 500);
    } catch (err) {
      console.error(err);
      toast(err.message || 'Save failed', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  form.querySelector('[data-cancel]')?.addEventListener('click', () => {
    window.location.href = href('/admin/places');
  });

  form.querySelector('[data-delete]')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: `Delete "${place.name}"?`, message: 'This will permanently remove this destination.', confirmText: 'Delete' });
    if (!ok) return;
    try {
      await deletePlace(place.id);
      logAdmin('delete', 'place', place.id, { name: place.name });
      toast('Place deleted', 'success');
      window.location.href = href('/admin/places');
    } catch (err) {
      toast(err.message || 'Delete failed', 'error');
    }
  });
}

// --- small field builders ---
function fieldText(name, label, value, required, hint) {
  return `
    <div class="field">
      <label class="field__label" for="f-${name}">${label}${required ? ' *' : ''}</label>
      <input class="input" id="f-${name}" name="${name}" type="text" value="${esc(value ?? '')}" ${required ? 'required' : ''} />
      ${hint ? `<small class="field__hint">${hint}</small>` : ''}
    </div>`;
}

function fieldNumber(name, label, value) {
  return `
    <div class="field">
      <label class="field__label" for="f-${name}">${label}</label>
      <input class="input" id="f-${name}" name="${name}" type="number" step="any" value="${esc(value ?? '')}" />
    </div>`;
}

function fieldTextarea(name, label, value, required, rows, full) {
  return `
    <div class="field ${full ? 'field--full' : ''}">
      <label class="field__label" for="f-${name}">${label}${required ? ' *' : ''}</label>
      <textarea class="textarea" id="f-${name}" name="${name}" rows="${rows}" ${required ? 'required' : ''}>${esc(value ?? '')}</textarea>
    </div>`;
}

function fieldSelect(name, label, options, valueKey, labelKey, selected, required, depends) {
  return `
    <div class="field">
      <label class="field__label" for="f-${name}">${label}${required ? ' *' : ''}</label>
      <select class="select" id="f-${name}" name="${name}" ${required ? 'required' : ''}>
        <option value="">Select ${label.toLowerCase()}</option>
        ${options.map((o) => `<option value="${esc(o[valueKey])}" ${selected === o[valueKey] ? 'selected' : ''}>${esc(o[labelKey])}</option>`).join('')}
      </select>
    </div>`;
}

function thingRow(value, index) {
  return `
    <div class="thing-row">
      <input class="input" type="text" value="${esc(value)}" placeholder="e.g. Watch the sunset at Laboni Point" />
      <button type="button" class="table-action table-action--danger" data-remove-thing aria-label="Remove"><i data-lucide="X"></i></button>
    </div>`;
}

function cap(s) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}