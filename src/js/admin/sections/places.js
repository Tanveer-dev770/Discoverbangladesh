import { adminListPlaces } from '../../api/places.js';
import { deletePlace, setPlaceFlag } from '../../api/admin.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { confirmDialog } from '../../components/modal.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';
import { href } from '../../config.js';
import { placeImage } from '../../components/cards.js';

export async function placesSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  const query = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(query.get('page') || '1', 10) || 1);
  const q = query.get('q') || '';
  const published = query.get('published') || '';

  try {
    const { data, count } = await adminListPlaces({ page, q, published });
    const totalPages = Math.max(1, Math.ceil(count / 25));

    main.innerHTML = `
      <div class="admin-toolbar">
        <form class="admin-search" method="get" action="${href('/admin/places')}">
          <i data-lucide="Search"></i>
          <input class="input" type="search" name="q" value="${esc(q)}" placeholder="Search places…" />
          <button class="btn btn--primary btn--sm" type="submit">Search</button>
        </form>
        <select class="select" style="width:auto;min-width:150px;" onchange="location.href=this.value">
          <option value="${href('/admin/places')}" ${published === '' ? 'selected' : ''}>All statuses</option>
          <option value="${href('/admin/places?published=true')}" ${published === 'true' ? 'selected' : ''}>Published</option>
          <option value="${href('/admin/places?published=false')}" ${published === 'false' ? 'selected' : ''}>Drafts</option>
        </select>
        <a class="btn btn--primary" href="${href('/admin/places/new')}"><i data-lucide="Plus"></i> New place</a>
      </div>

      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Destinations <span class="cell-muted">(${count})</span></h2></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Place</th><th>Location</th><th>Status</th><th>Views</th><th>Actions</th></tr></thead>
              <tbody>
                ${data.length ? data.map((p) => `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:12px;">
                        <img class="table-thumb" src="${placeImage(p)}" alt="" />
                        <div>
                          <div class="cell-title">${esc(p.name)}</div>
                          <div class="cell-muted">/${esc(p.slug)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="cell-muted">${esc(p.district_name || '—')}${p.division_name ? ', ' + esc(p.division_name) : ''}</td>
                    <td>
                      <button class="pill ${p.published ? 'pill--published' : 'pill--draft'}" data-toggle-published data-id="${esc(p.id)}" title="Toggle publish status">${p.published ? 'Published' : 'Draft'}</button>
                      <button class="pill pill--featured" data-toggle-featured data-id="${esc(p.id)}" style="${p.featured ? '' : 'background:var(--surface-alt);color:var(--muted);'}">${p.featured ? 'Featured' : 'Not featured'}</button>
                    </td>
                    <td class="cell-muted">${Number(p.views || 0).toLocaleString()}</td>
                    <td>
                      <div class="table-actions">
                        <a class="table-action" href="${href('/places/' + p.slug)}" target="_blank" rel="noopener" title="View"><i data-lucide="Eye"></i></a>
                        <a class="table-action" href="${href('/admin/places/' + p.slug)}" title="Edit"><i data-lucide="Pencil"></i></a>
                        <button class="table-action table-action--danger" data-delete data-id="${esc(p.id)}" data-name="${esc(p.name)}" title="Delete"><i data-lucide="Trash2"></i></button>
                      </div>
                    </td>
                  </tr>`).join('') : '<tr><td colspan="5" class="cell-muted" style="text-align:center;padding:36px;">No places found.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="admin-panel__body" style="display:flex;justify-content:center;">
          ${pager(page, totalPages, href('/admin/places'), { q, published })}
        </div>
      </div>
    `;

    refreshIcons();
    bindTableActions(main);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load places', err.message);
  }
}

function bindTableActions(main) {
  main.querySelectorAll('[data-toggle-published]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await setPlaceFlag(btn.dataset.id, 'published', !btn.classList.contains('pill--published'));
        toast('Status updated', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Update failed', 'error');
      }
    });
  });
  main.querySelectorAll('[data-toggle-featured]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const featured = !btn.classList.contains('pill--featured');
      try {
        await setPlaceFlag(btn.dataset.id, 'featured', featured);
        toast(featured ? 'Marked featured' : 'Unfeatured', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Update failed', 'error');
      }
    });
  });
  main.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: `Delete "${btn.dataset.name}"?`, message: 'This will permanently remove the destination.', confirmText: 'Delete' });
      if (!ok) return;
      try {
        await deletePlace(btn.dataset.id);
        toast('Place deleted', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Delete failed', 'error');
      }
    });
  });
}

function pager(page, totalPages, basePath, extra) {
  if (totalPages <= 1) return '';
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (totalPages > 9 && i !== 1 && i !== totalPages && Math.abs(i - page) > 2) {
      if (pages[pages.length - 1] !== '…') pages.push('…');
      continue;
    }
    const params = new URLSearchParams(extra);
    params.set('page', String(i));
    pages.push(i);
  }
  return `<div class="pagination">
    <a class="pagination__btn ${page <= 1 ? 'disabled' : ''}" href="${basePath}?${qs(extra, Math.max(1, page - 1))}">Prev</a>
    ${pages.map((p) => p === '…' ? '<span class="pagination__btn disabled">…</span>' : `<a class="pagination__btn ${p === page ? 'is-active' : ''}" ${p === page ? 'aria-current="page"' : ''} href="${basePath}?${qs(extra, p)}">${p}</a>`).join('')}
    <a class="pagination__btn ${page >= totalPages ? 'disabled' : ''}" href="${basePath}?${qs(extra, Math.min(totalPages, page + 1))}">Next</a>
  </div>`;
}

function qs(extra, page) {
  const params = new URLSearchParams(extra || {});
  params.set('page', String(page));
  return params.toString();
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}