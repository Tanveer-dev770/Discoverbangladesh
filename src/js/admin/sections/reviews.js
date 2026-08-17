import { listReviews, updateReviewStatus, deleteReview } from '../../api/reviews.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { confirmDialog } from '../../components/modal.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';

export async function reviewsSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `<div class="admin-loading"><div class="skeleton skeleton-hero"></div></div>`;

  try {
    const status = new URLSearchParams(window.location.search).get('status') || '';
    const reviews = await listReviews({ status: status || 'all' });

    main.innerHTML = `
      <div class="admin-toolbar">
        <a class="btn ${!status ? 'btn--primary' : 'btn--ghost'} btn--sm" href="${'/admin/reviews'}">All</a>
        <a class="btn ${status === 'approved' ? 'btn--primary' : 'btn--ghost'} btn--sm" href="${'/admin/reviews?status=approved'}">Approved</a>
        <a class="btn ${status === 'pending' ? 'btn--primary' : 'btn--ghost'} btn--sm" href="${'/admin/reviews?status=pending'}">Pending</a>
        <a class="btn ${status === 'rejected' ? 'btn--primary' : 'btn--ghost'} btn--sm" href="${'/admin/reviews?status=rejected'}">Rejected</a>
      </div>
      <div class="admin-panel">
        <div class="admin-panel__head"><h2>Reviews</h2></div>
        <div class="admin-panel__body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Place</th><th>Author</th><th>Rating</th><th>Review</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${reviews.length ? reviews.map((r) => `
                  <tr data-review-id="${esc(r.id)}">
                    <td class="cell-title">${esc(r.place_name || 'Place #' + esc(r.place_id))}</td>
                    <td class="cell-muted">${esc(r.full_name || 'Traveler')}</td>
                    <td><span style="color:#f59e0b;letter-spacing:2px;">${'★'.repeat(Math.max(0, Math.min(5, Number(r.rating) || 0)))}</span></td>
                    <td>
                      <div class="cell-title" style="font-weight:600;">${esc(r.title || '—')}</div>
                      <div class="cell-muted" style="max-width:280px;">${esc((r.body || '').slice(0, 120))}</div>
                    </td>
                    <td><span class="pill ${pillClass(r.status)}">${esc(r.status || 'pending')}</span></td>
                    <td>
                      <div class="table-actions">
                        ${r.status !== 'approved' ? `<button class="table-action" data-status data-id="${esc(r.id)}" data-to="approved" title="Approve"><i data-lucide="Check"></i></button>` : ''}
                        ${r.status !== 'rejected' ? `<button class="table-action table-action--danger" data-status data-id="${esc(r.id)}" data-to="rejected" title="Reject"><i data-lucide="X"></i></button>` : ''}
                        <button class="table-action table-action--danger" data-delete data-id="${esc(r.id)}" title="Delete"><i data-lucide="Trash2"></i></button>
                      </div>
                    </td>
                  </tr>`).join('') : '<tr><td colspan="6" class="cell-muted" style="text-align:center;padding:36px;">No reviews here.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    bindActions(main);
  } catch (err) {
    console.error(err);
    main.innerHTML = errorBox('Could not load reviews', err.message);
  }
}

function pillClass(status) {
  if (status === 'approved') return 'pill--published';
  if (status === 'rejected') return 'pill--draft';
  return 'pill--featured';
}

function bindActions(main) {
  main.querySelectorAll('[data-status]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await updateReviewStatus(btn.dataset.id, btn.dataset.to);
        toast('Review updated', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Update failed', 'error');
      }
    });
  });
  main.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Delete review?', message: 'This will permanently remove the review.', confirmText: 'Delete' });
      if (!ok) return;
      try {
        await deleteReview(btn.dataset.id);
        toast('Review deleted', 'success');
        location.reload();
      } catch (err) {
        toast(err.message || 'Delete failed', 'error');
      }
    });
  });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}