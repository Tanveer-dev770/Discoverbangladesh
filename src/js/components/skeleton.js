import { refreshIcons } from './icons.js';

export function placeSkeleton() {
  return `
    <div class="skeleton-card">
      <div class="skeleton skeleton-card__media"></div>
      <div class="skeleton-card__body">
        <div class="skeleton skeleton-card__line skeleton-card__line--w80"></div>
        <div class="skeleton skeleton-card__line skeleton-card__line--w60"></div>
        <div class="skeleton skeleton-card__line"></div>
      </div>
    </div>`;
}

export function skeletonGrid(count = 6) {
  let html = '';
  for (let i = 0; i < count; i++) html += placeSkeleton();
  return html;
}

export function pageSkeleton() {
  return `
    <div class="skeleton skeleton-hero"></div>
    <div class="container" style="padding-top:24px;">
      <div class="grid grid--places">${skeletonGrid(6)}</div>
    </div>`;
}

export function rowSkeleton() {
  return '<div class="skeleton skeleton-card__line" style="height:44px"></div>';
}

export function tableSkeleton(rows = 6, cols = 5) {
  let html = '';
  for (let r = 0; r < rows; r++) {
    let cells = '';
    for (let c = 0; c < cols; c++) {
      cells += `<td><div class="skeleton" style="height:18px"></div></td>`;
    }
    html += `<tr>${cells}</tr>`;
  }
  return `<table class="admin-table"><tbody>${html}</tbody></table>`;
}