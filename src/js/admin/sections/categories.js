import { listCategories } from '../../api/categories.js';
import { createCategory, updateCategory, deleteCategory, logAdmin } from '../../api/admin.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { confirmDialog, openModal } from '../../components/modal.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';
import { slugify } from '../../utils.js';

const ICON_OPTIONS = ['Waves', 'Mountain', 'TreePine', 'Droplets', 'Sailboat', 'Landmark', 'Church', 'Library', 'PawPrint', 'Tent', 'Users', 'Leaf', 'Palette', 'Flower2', 'MapPin', 'Compass', 'Sun', 'Star', 'Sparkles', 'Heart'];

export async function categoriesSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const categories = await listCategories();
    main.innerHTML = `
      <div class="admin-toolbar">
        <a class="btn btn--primary" data-new-category><i data-lucide="Plus"></i> New experience</a>
      </div>
      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Travel experiences <span class="cell-muted">(${categories.length})</span></h2></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Name</th><th>Icon</th><th>Slug</th><th>Actions</th></tr></thead>
              <tbody>
                ${categories.map((c) => `
                  <tr>
                    <td>
                      <div class="cell-title">${esc(c.name)}</div>
                      <div class="cell-muted">${esc(c.bn_name || '')}</div>
                    </td>
                    <td><span class="admin-stat__icon" style="width:38px;height:38px;border-radius:10px;"><i data-lucide="${esc(c.icon || 'Tag')}"></i></span></td>
                    <td class="cell-muted">/${esc(c.slug)}</td>
                    <td><div class="table-actions">
                      <button class="table-action" data-edit data-id="${esc(c.id)}" title="Edit"><i data-lucide="Pencil"></i></button>
                      <button class="table-action table-action--danger" data-delete data-id="${esc(c.id)}" data-name="${esc(c.name)}" title="Delete"><i data-lucide="Trash2"></i></button>
                    </div></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    bindCategories(main, categories);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load categories', err.message);
  }
}

function bindCategories(main, all) {
  main.querySelector('[data-new-category]').addEventListener('click', () => categoryModal(null, async (payload) => {
    const created = await createCategory(payload);
    logAdmin('create', 'category', created.id, { name: created.name });
    toast('Experience created', 'success');
    location.reload();
  }));

  main.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = all.find((c) => c.id === btn.dataset.id);
      if (!current) return;
      categoryModal(current, async (payload) => {
        await updateCategory(current.id, payload);
        logAdmin('update', 'category', current.id, { name: payload.name });
        toast('Experience updated', 'success');
        location.reload();
      });
    });
  });

  main.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: `Delete "${btn.dataset.name}"?`, message: 'This will remove the experience category.', confirmText: 'Delete' });
      if (!ok) return;
      try {
        await deleteCategory(btn.dataset.id);
        toast('Experience deleted', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Delete failed', 'error');
      }
    });
  });
}

function categoryModal(current, onSubmit) {
  const { el: m, close } = openModal({
    title: current ? `Edit ${current.name}` : 'New experience',
    body: `
      <form id="category-form" class="grid-form">
        <div class="field"><label class="field__label">Name</label><input class="input" name="name" required value="${esc(current?.name || '')}" /></div>
        <div class="field"><label class="field__label">Name (বাংলা)</label><input class="input" name="bn_name" value="${esc(current?.bn_name || '')}" /></div>
        <div class="field"><label class="field__label">Slug</label><input class="input" name="slug" value="${esc(current?.slug || '')}" placeholder="auto" /></div>
        <div class="field"><label class="field__label">Icon</label>
          <select class="select" name="icon">${ICON_OPTIONS.map((i) => `<option value="${i}" ${current?.icon === i.toLowerCase() || (current?.icon || '').toLowerCase() === i.toLowerCase() || (!current?.icon && i === 'Tag') ? 'selected' : ''}>${i}</option>`).join('')}</select>
        </div>
        <div class="field"><label class="field__label">Sort order</label><input class="input" name="sort_order" type="number" value="${esc(current?.sort_order ?? 0)}" /></div>
        <div class="field field--full"><label class="field__label">Description</label><textarea class="textarea" name="description" rows="3">${esc(current?.description || '')}</textarea></div>
      </form>`,
    foot: `<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-save>Save</button>`,
  });

  m.querySelector('[data-cancel]').addEventListener('click', close);
  m.querySelector('[data-save]').addEventListener('click', () => {
    const f = m.querySelector('#category-form');
    const name = f.name.value.trim();
    if (!name) return;
    onSubmit({
      name,
      bn_name: f.bn_name.value.trim(),
      slug: f.slug.value.trim() || slugify(name),
      icon: f.icon.value.toLowerCase(),
      description: f.description.value.trim(),
      sort_order: Number(f.sort_order.value) || 0,
    });
    close();
  });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}