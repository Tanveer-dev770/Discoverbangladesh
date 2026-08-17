import { listDistricts } from '../../api/districts.js';
import { listDivisions } from '../../api/divisions.js';
import { createDistrict, updateDistrict, deleteDistrict, logAdmin } from '../../api/admin.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { confirmDialog, openModal } from '../../components/modal.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';
import { slugify } from '../../utils.js';

export async function districtsSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const [districts, divisions] = await Promise.all([listDistricts({}), listDivisions()]);
    main.innerHTML = `
      <div class="admin-toolbar">
        <form class="admin-search" id="district-filter">
          <i data-lucide="Search"></i>
          <input class="input" type="search" placeholder="Filter districts…" />
          <select class="select" style="width:auto;min-width:170px;"><option value="">All divisions</option>
            ${divisions.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}
          </select>
        </form>
        <a class="btn btn--primary" data-new-district><i data-lucide="Plus"></i> New district</a>
      </div>
      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Districts <span class="cell-muted">(${districts.length})</span></h2></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>District</th><th>Division</th><th>Slug</th><th>Actions</th></tr></thead>
              <tbody id="district-rows">
                ${districts.map((d) => row(d)).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    bindDistricts(main, districts, divisions);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load districts', err.message);
  }
}

function row(d) {
  return `
    <tr data-row-id="${esc(d.id)}" data-division="${esc(d.division_id || '')}" data-name="${esc(d.name.toLowerCase())}" data-bn="${esc(d.bn_name.toLowerCase())}">
      <td>
        <div class="cell-title">${esc(d.name)}</div>
        <div class="cell-muted">${esc(d.bn_name || '')}</div>
      </td>
      <td class="cell-muted">${esc(d.division_name || '—')}</td>
      <td class="cell-muted">/${esc(d.slug)}</td>
      <td><div class="table-actions">
        <button class="table-action" data-edit data-id="${esc(d.id)}" title="Edit"><i data-lucide="Pencil"></i></button>
        <button class="table-action table-action--danger" data-delete data-id="${esc(d.id)}" data-name="${esc(d.name)}" title="Delete"><i data-lucide="Trash2"></i></button>
      </div></td>
    </tr>`;
}

function bindDistricts(main, all, divisions) {
  // filtering
  const form = document.getElementById('district-filter');
  const qInput = form.querySelector('input[type="search"]');
  const divSelect = form.querySelector('select');
  const tbody = document.getElementById('district-rows');
  const apply = () => {
    const q = qInput.value.trim().toLowerCase();
    const div = divSelect.value;
    const rows = all
      .filter((d) => (!q || d.name.toLowerCase().includes(q) || d.bn_name.toLowerCase().includes(q)) && (!div || d.division_id === div))
      .map(row).join('') || '<tr><td colspan="4" class="cell-muted" style="text-align:center;padding:32px;">No districts match.</td></tr>';
    tbody.innerHTML = rows;
    bindRowActions(main);
    refreshIcons();
  };
  qInput.addEventListener('input', apply);
  divSelect.addEventListener('change', apply);

  main.querySelector('[data-new-district]').addEventListener('click', () => districtModal(null, divisions, async (payload) => {
    const created = await createDistrict(payload);
    logAdmin('create', 'district', created.id, { name: created.name });
    toast('District created', 'success');
    location.reload();
  }));

  bindRowActions(main);
}

function bindRowActions(main) {
  main.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.onclick = async () => {
      const { getDistrictById } = await import('../../api/districts.js');
      const { listDivisions } = await import('../../api/divisions.js');
      const [current, divisions] = await Promise.all([getDistrictById(btn.dataset.id), listDivisions()]);
      districtModal(current, divisions, async (payload) => {
        await updateDistrict(current.id, payload);
        logAdmin('update', 'district', current.id, { name: payload.name });
        toast('District updated', 'success');
        location.reload();
      });
    };
  });
  main.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.onclick = async () => {
      const ok = await confirmDialog({ title: `Delete "${btn.dataset.name}"?`, message: 'This will remove the district.', confirmText: 'Delete' });
      if (!ok) return;
      try {
        await deleteDistrict(btn.dataset.id);
        toast('District deleted', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Delete failed', 'error');
      }
    };
  });
}

function districtModal(current, divisions, onSubmit) {
  const { el: m, close } = openModal({
    title: current ? `Edit ${current.name}` : 'New district',
    body: `
      <form id="district-form" class="grid-form">
        <div class="field"><label class="field__label">Name</label><input class="input" name="name" required value="${esc(current?.name || '')}" /></div>
        <div class="field"><label class="field__label">Name (বাংলা)</label><input class="input" name="bn_name" value="${esc(current?.bn_name || '')}" /></div>
        <div class="field"><label class="field__label">Slug</label><input class="input" name="slug" value="${esc(current?.slug || '')}" placeholder="auto" /></div>
        <div class="field"><label class="field__label">Division</label>
          <select class="select" name="division_id" required>
            <option value="">Select division</option>
            ${divisions.map((d) => `<option value="${esc(d.id)}" ${current?.division_id === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label class="field__label">Sort order</label><input class="input" name="sort_order" type="number" value="${esc(current?.sort_order ?? 0)}" /></div>
        <div class="field"><label class="field__label">Population</label><input class="input" name="population" type="number" value="${esc(current?.population ?? '')}" /></div>
        <div class="field"><label class="field__label">Area (km²)</label><input class="input" name="area" type="number" step="any" value="${esc(current?.area ?? '')}" /></div>
        <div class="field field--full"><label class="field__label">Description</label><textarea class="textarea" name="description" rows="3">${esc(current?.description || '')}</textarea></div>
      </form>`,
    foot: `<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-save>Save</button>`,
  });

  m.querySelector('[data-cancel]').addEventListener('click', close);
  m.querySelector('[data-save]').addEventListener('click', () => {
    const f = m.querySelector('#district-form');
    const name = f.name.value.trim();
    if (!name || !f.division_id.value) return;
    onSubmit({
      name,
      bn_name: f.bn_name.value.trim(),
      slug: f.slug.value.trim() || slugify(name),
      division_id: f.division_id.value,
      description: f.description.value.trim(),
      sort_order: Number(f.sort_order.value) || 0,
      population: f.population.value ? Number(f.population.value) : null,
      area: f.area.value ? Number(f.area.value) : null,
    });
    close();
  });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}