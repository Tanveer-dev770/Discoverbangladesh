import { listDivisions } from '../../api/divisions.js';
import { createDivision, updateDivision, deleteDivision, logAdmin, nextSlug } from '../../api/admin.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { confirmDialog, openModal } from '../../components/modal.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';
import { href } from '../../config.js';
import { slugify } from '../../utils.js';

export async function divisionsSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const divisions = await listDivisions();
    main.innerHTML = `
      <div class="admin-toolbar">
        <a class="btn btn--primary" data-new-division><i data-lucide="Plus"></i> New division</a>
      </div>
      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Divisions <span class="cell-muted">(${divisions.length})</span></h2></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Division</th><th>Slug</th><th>Featured</th><th>Actions</th></tr></thead>
              <tbody>
                ${divisions.map((d) => `
                  <tr data-division-id="${esc(d.id)}">
                    <td>
                      <div class="cell-title">${esc(d.name)}</div>
                      <div class="cell-muted">${esc(d.bn_name || '')}</div>
                    </td>
                    <td class="cell-muted">/${esc(d.slug)}</td>
                    <td><span class="pill ${d.featured ? 'pill--featured' : ''}" style="${d.featured ? '' : 'background:var(--surface-alt);color:var(--muted);'}">${d.featured ? 'Featured' : '—'}</span></td>
                    <td><div class="table-actions">
                      <button class="table-action" data-edit-division data-id="${esc(d.id)}" title="Edit"><i data-lucide="Pencil"></i></button>
                      <button class="table-action table-action--danger" data-delete-division data-id="${esc(d.id)}" data-name="${esc(d.name)}" title="Delete"><i data-lucide="Trash2"></i></button>
                    </div></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    bindDivisions(main, divisions);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load divisions', err.message);
  }
}

function bindDivisions(main, all) {
  main.querySelector('[data-new-division]').addEventListener('click', () => divisionModal(null, async (payload) => {
    const created = await createDivision(payload);
    logAdmin('create', 'division', created.id, { name: created.name });
    toast('Division created', 'success');
    location.reload();
  }));

  main.querySelectorAll('[data-edit-division]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const current = all.find((d) => d.id === btn.dataset.id);
      if (!current) return;
      divisionModal(current, async (payload) => {
        await updateDivision(current.id, payload);
        logAdmin('update', 'division', current.id, { name: payload.name });
        toast('Division updated', 'success');
        location.reload();
      });
    });
  });

  main.querySelectorAll('[data-delete-division]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: `Delete "${btn.dataset.name}"?`, message: 'This will remove the division.', confirmText: 'Delete' });
      if (!ok) return;
      try {
        await deleteDivision(btn.dataset.id);
        toast('Division deleted', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Delete failed', 'error');
      }
    });
  });
}

function divisionModal(current, onSubmit) {
  const { el: m, close } = openModal({
    title: current ? `Edit ${current.name}` : 'New division',
    body: `
      <form id="division-form" class="grid-form">
        <div class="field"><label class="field__label">Name</label><input class="input" name="name" required value="${esc(current?.name || '')}" /></div>
        <div class="field"><label class="field__label">Name (বাংলা)</label><input class="input" name="bn_name" value="${esc(current?.bn_name || '')}" /></div>
        <div class="field"><label class="field__label">Slug</label><input class="input" name="slug" value="${esc(current?.slug || '')}" placeholder="auto" /></div>
        <div class="field"><label class="field__label">Sort order</label><input class="input" name="sort_order" type="number" value="${esc(current?.sort_order ?? 0)}" /></div>
        <div class="field field--full"><label class="field__label">Description</label><textarea class="textarea" name="description" rows="3">${esc(current?.description || '')}</textarea></div>
        <div class="field field--full"><label class="switch"><input type="checkbox" name="featured" ${current?.featured ? 'checked' : ''} /><span>Featured</span></label></div>
      </form>`,
    foot: `<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-save>Save</button>`,
  });

  m.querySelector('[data-cancel]').addEventListener('click', close);
  m.querySelector('[data-save]').addEventListener('click', () => {
    const f = m.querySelector('#division-form');
    const name = f.name.value.trim();
    if (!name) return;
    onSubmit({
      name,
      bn_name: f.bn_name.value.trim(),
      slug: f.slug.value.trim() || slugify(name),
      description: f.description.value.trim(),
      sort_order: Number(f.sort_order.value) || 0,
      featured: f.featured.checked,
    });
    close();
  });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}