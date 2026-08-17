import { listMedia, deleteImage, uploadImage } from '../../api/admin.js';
import { getState, isAdmin } from '../../state.js';
import { refreshIcons } from '../../components/icons.js';
import { confirmDialog } from '../../components/modal.js';
import { toast } from '../../components/toast.js';
import { errorBox } from '../bootstrap.js';

export async function mediaSection(main) {
  if (!isAdmin()) {
    main.innerHTML = errorBox('Forbidden', 'Admin access required.');
    return;
  }
  main.innerHTML = `
    <div class="uploader" id="media-uploader">
      <i data-lucide="CloudUpload"></i>
      <strong>Upload images</strong>
      <small>Drop files here or click to browse (PNG, JPG, WEBP).</small>
      <input type="file" multiple accept="image/*" />
    </div>
    <div class="admin-panel">
      <div class="admin-panel__head"><h2>Media library</h2></div>
      <div class="admin-panel__body">
        <div class="media-grid" id="media-grid"><div class="skeleton skeleton-card" style="height:160px;"></div></div>
      </div>
    </div>
  `;
  refreshIcons();
  bindUploader(main);
  await loadMedia(main);
}

async function loadMedia(main) {
  try {
    const items = await listMedia();
    const grid = main.querySelector('#media-grid');
    if (!items.length) {
      grid.innerHTML = `<div class="state" style="grid-column:1/-1;"><p class="text-muted">No images yet — upload your first one above.</p></div>`;
      return;
    }
    grid.innerHTML = items.map((m) => `
      <div class="media-item">
        <img src="${esc(m.url)}" alt="" loading="lazy" />
        <div class="media-item__body">
          <small>${esc(m.name || '')}</small>
          <button class="table-action table-action--danger" data-delete-media data-name="${esc(m.name)}" title="Delete"><i data-lucide="Trash2"></i></button>
        </div>
      </div>`).join('');
    refreshIcons();

    grid.querySelectorAll('[data-delete-media]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await confirmDialog({ title: 'Delete image?', message: `Remove "${btn.dataset.name}" from storage?`, confirmText: 'Delete' });
        if (!ok) return;
        try {
          await deleteImage(btn.dataset.name);
          toast('Image deleted', 'success');
          loadMedia(main);
        } catch (err) {
          toast(err.message || 'Delete failed', 'error');
        }
      });
    });
  } catch (err) {
    console.error(err);
    const grid = main.querySelector('#media-grid');
    grid.innerHTML = `<div class="state" style="grid-column:1/-1;"><p class="text-muted">${esc(err.message || 'Could not load media.')}</p></div>`;
  }
}

function bindUploader(main) {
  const uploader = main.querySelector('#media-uploader');
  const input = uploader.querySelector('input[type="file"]');

  uploader.addEventListener('click', () => input.click());
  uploader.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploader.classList.add('is-drag');
  });
  uploader.addEventListener('dragleave', () => uploader.classList.remove('is-drag'));
  uploader.addEventListener('drop', (e) => {
    e.preventDefault();
    uploader.classList.remove('is-drag');
    handleFiles(e.dataTransfer.files, main);
  });
  input.addEventListener('change', () => handleFiles(input.files, main));
}

async function handleFiles(files, main) {
  const arr = [...(files || [])].filter((f) => f.type.startsWith('image/'));
  if (!arr.length) return;
  const btn = main.querySelector('#media-uploader input[type="file"]');
  const uploadBtn = main.querySelector('#media-uploader');
  uploadBtn.innerHTML = `<i data-lucide="Loader2"></i><strong>Uploading ${arr.length} image${arr.length > 1 ? 's' : ''}…</strong>`;
  refreshIcons();
  try {
    for (const file of arr) {
      await uploadImage(file, 'media');
    }
    toast(`${arr.length} image${arr.length > 1 ? 's' : ''} uploaded`, 'success');
    location.reload();
  } catch (err) {
    toast(err.message || 'Upload failed', 'error');
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}