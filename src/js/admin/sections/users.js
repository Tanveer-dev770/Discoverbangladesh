import { listProfiles, updateProfileRole } from '../../api/users.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';

export async function usersSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const profiles = await listProfiles();
    main.innerHTML = `
      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Users <span class="cell-muted">(${profiles.length})</span></h2></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>User</th><th>Role</th><th>Joined</th></tr></thead>
              <tbody>
                ${profiles.length ? profiles.map((u) => `
                  <tr>
                    <td>
                      <div class="cell-title">${esc(u.full_name || '—')}</div>
                      <div class="cell-muted">${esc(u.email || '')}</div>
                    </td>
                    <td>
                      <select class="select" data-role data-id="${esc(u.id)}" data-name="${esc(u.full_name || u.email || 'user')}" style="width:auto;min-width:110px;padding:.3rem .5rem;font-size:.8rem;">
                        <option value="user" ${u.role !== 'admin' ? 'selected' : ''}>User</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                      </select>
                    </td>
                    <td class="cell-muted">${fmtDate(u.created_at)}</td>
                  </tr>`).join('') : '<tr><td colspan="3" class="cell-muted" style="text-align:center;padding:36px;">No users yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    bindUsers(main);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load users', err.message);
  }
}

function bindUsers(main) {
  main.querySelectorAll('[data-role]').forEach((select) => {
    select.addEventListener('change', async () => {
      const role = select.value;
      try {
        await updateProfileRole(select.dataset.id, role);
        toast(`${select.dataset.name} is now ${role === 'admin' ? 'an administrator' : 'a regular user'}`, 'success');
      } catch (err) {
        toast(err.message || 'Role update failed', 'error');
        select.value = select.dataset.role || 'user';
      }
    });
  });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '—';
  }
}