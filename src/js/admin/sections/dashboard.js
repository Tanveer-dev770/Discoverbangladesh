import { dashboardStats, recentPlacesAdmin } from '../../api/stats.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { errorBox } from '../bootstrap.js';
import { href } from '../../config.js';

export async function dashboardSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'You do not have admin access.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const stats = await dashboardStats();
    const recent = await recentPlacesAdmin(8);

    main.innerHTML = `
      <div class="admin-cards">
        ${statCard('MapPin', 'Total places', stats.totalPlaces, '')}
        ${statCard('Eye', 'Published', stats.published, 'is-active')}
        ${statCard('FileEdit', 'Drafts', stats.drafts, '')}
        ${statCard('Layers', 'Divisions', stats.divisions, 'is-active')}
        ${statCard('Grid2X2', 'Districts', stats.districts, '')}
        ${statCard('Tags', 'Experiences', stats.categories, 'is-active')}
        ${statCard('Users', 'Users', stats.users, '')}
        ${statCard('Star', 'Featured', countFeatured(recent), '')}
      </div>

      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Recent destinations</h2><a class="btn btn--ghost btn--sm" href="${href('/admin/places')}">Manage all</a></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Place</th><th>Status</th><th>Category</th><th>Added</th><th></th></tr></thead>
              <tbody>
                ${recent.length ? recent.map((p) => `
                  <tr>
                    <td>
                      <div class="cell-title">${esc(p.name)}</div>
                      <div class="cell-muted">/${esc(p.slug || '')}</div>
                    </td>
                    <td>
                      <span class="pill ${p.published ? 'pill--published' : 'pill--draft'}">${p.published ? 'Published' : 'Draft'}</span>
                      ${p.featured ? '<span class="pill pill--featured">Featured</span>' : ''}
                    </td>
                    <td class="cell-muted">${esc(p.category_name || '—')}</td>
                    <td class="cell-muted">${fmtDate(p.created_at)}</td>
                    <td>
                      <div class="table-actions">
                        <a class="table-action" href="${href('/admin/places/' + (p.slug || p.id))}" aria-label="Edit"><i data-lucide="Pencil"></i></a>
                      </div>
                    </td>
                  </tr>`).join('') : '<tr><td colspan="5" class="cell-muted" style="text-align:center;padding:32px;">No places yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      ${stats.byDivision.length || stats.byCategory.length ? `
        <div class="chart-row">
          <div class="admin-panel">
            <div class="admin-panel__head"><h2>Places by division</h2></div>
            <div class="admin-panel__body"><div class="chart-box"><canvas id="chart-division"></canvas></div></div>
          </div>
          <div class="admin-panel">
            <div class="admin-panel__head"><h2>Places by experience</h2></div>
            <div class="admin-panel__body"><div class="chart-box"><canvas id="chart-category"></canvas></div></div>
          </div>
        </div>` : ''}

      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Quick actions</h2></div>
        <div class="admin-panel__body">
          <div class="action-bar">
            <a class="btn btn--primary" href="${href('/admin/places/new')}"><i data-lucide="Plus"></i> Add destination</a>
            <a class="btn btn--ghost" href="${href('/admin/settings')}"><i data-lucide="Settings"></i> Site settings</a>
            <a class="btn btn--ghost" href="${href('/admin/media')}"><i data-lucide="Image"></i> Media library</a>
          </div>
        </div>
      </div>
    `;

    refreshIcons();
    if (stats.byDivision.length || stats.byCategory.length) drawCharts(stats);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load dashboard', err.message);
  }
}

function statCard(icon, label, value, variant) {
  return `
    <div class="admin-stat">
      <div class="admin-stat__icon ${variant}"><i data-lucide="${icon}"></i></div>
      <div><strong>${value}</strong><span>${label}</span></div>
    </div>`;
}

function countFeatured(recent) {
  return (recent || []).filter((p) => p.featured).length;
}

async function drawCharts(stats) {
  try {
    const { Chart, registerables } = await import('chart.js');
    Chart.register(...registerables);
    const common = { responsive: true, maintainAspectRatio: false };
    const divEl = document.getElementById('chart-division');
    const catEl = document.getElementById('chart-category');
    if (divEl) {
      new Chart(divEl, {
        type: 'bar',
        data: {
          labels: stats.byDivision.map((d) => d.label),
          datasets: [{ label: 'Destinations', data: stats.byDivision.map((d) => d.value), backgroundColor: '#0c6b3f', borderRadius: 6 }],
        },
        options: { ...common, plugins: { legend: { display: false } } },
      });
    }
    if (catEl) {
      new Chart(catEl, {
        type: 'doughnut',
        data: {
          labels: stats.byCategory.map((c) => c.label),
          datasets: [{ data: stats.byCategory.map((c) => c.value), backgroundColor: ['#0c6b3f', '#e11d48', '#d97706', '#0369a1', '#7c3aed', '#0f766e', '#b91c1c', '#4d7c0f'] }],
        },
        options: { ...common, plugins: { legend: { position: 'bottom' } } },
      });
    }
  } catch (err) {
    console.warn('Chart.js not available', err);
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '—';
  }
}