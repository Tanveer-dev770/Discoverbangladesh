import { href } from '../config.js';
import { escapeHtml } from '../utils.js';

export function crumb(items) {
  return `
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="${href('/')}">Home</a></li>
        ${items.map((it, i) => {
          if (it.url) return `<li><span class="breadcrumbs__sep">/</span><a href="${href(it.url)}">${escapeHtml(it.label)}</a></li>`;
          return `<li><span class="breadcrumbs__sep">/</span><span aria-current="page">${escapeHtml(it.label)}</span></li>`;
        }).join('')}
      </ol>
    </nav>`;
}

export function pageHero({ title, lead, crumb, extra }) {
  return `
    <section class="page-hero">
      <div class="container">
        ${crumb ? crumb : ''}
        <h1>${escapeHtml(title)}</h1>
        ${lead ? `<p>${escapeHtml(lead)}</p>` : ''}
        ${extra || ''}
      </div>
    </section>`;
}

export function sectionHead({ title, lead, link, linkLabel }) {
  return `
    <div class="section-head">
      <div>
        <h2>${escapeHtml(title)}</h2>
        ${lead ? `<p class="section-head__lead">${escapeHtml(lead)}</p>` : ''}
      </div>
      ${link ? `<a class="section-head__link" href="${href(link)}">${escapeHtml(linkLabel || 'View all')} <i data-lucide="ArrowRight"></i></a>` : ''}
    </div>`;
}

export function stateBlock({ icon = 'FolderOpen', title, text, action }) {
  return `
    <div class="state">
      <div class="state__icon"><i data-lucide="${icon}"></i></div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
      ${action || ''}
    </div>`;
}

export function loadErrorBlock(err) {
  return stateBlock({
    icon: 'AlertTriangle',
    title: 'Unable to load content',
    text: (err && err.message) || 'There was a problem connecting to the database.',
  });
}

export function filtersBar({ divisions, districts, categories, current, onApplyPath }) {
  const q = new URLSearchParams();
  const buildHref = (key, value) => {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    const qs = params.toString();
    return href(onApplyPath + (qs ? `?${qs}` : ''));
  };
  return `
    <div class="filters">
      <div class="filters__row">
        <div>
          <label class="filters__label" for="f-division">Division</label>
          <select class="select" id="f-division" onchange="location.href=this.value">
            <option value="${buildHref('division', '')}">All divisions</option>
            ${divisions.map((d) => `<option value="${buildHref('division', d.slug)}" ${current.division === d.slug ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="filters__label" for="f-district">District</label>
          <select class="select" id="f-district" onchange="location.href=this.value">
            <option value="${buildHref('district', '')}">All districts</option>
            ${districts.map((d) => `<option value="${buildHref('district', d.slug)}" ${current.district === d.slug ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="filters__label" for="f-category">Experience</label>
          <select class="select" id="f-category" onchange="location.href=this.value">
            <option value="${buildHref('category', '')}">All experiences</option>
            ${categories.map((c) => `<option value="${buildHref('category', c.slug)}" ${current.category === c.slug ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="filters__label" for="f-featured">Featured</label>
          <select class="select" id="f-featured" onchange="location.href=this.value">
            <option value="${buildHref('featured', '')}">All places</option>
            <option value="${buildHref('featured', 'true')}" ${current.featured === 'true' ? 'selected' : ''}>Featured only</option>
          </select>
        </div>
        <div>
          <label class="filters__label" for="f-sort">Sort</label>
          <select class="select" id="f-sort" onchange="location.href=this.value">
            ${[
              ['recommended', 'Recommended'],
              ['popular', 'Most popular'],
              ['az', 'Name A–Z'],
              ['newest', 'Newest'],
              ['budget', 'Budget (low first)'],
            ].map(([v, label]) => `<option value="${buildHref('sort', v)}" ${current.sort === v || (!current.sort && v === 'recommended') ? 'selected' : ''}>${label}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>`;
}

export function statRow(stats) {
  return `
    <div class="stat-row">
      ${stats.map((s) => `<div class="stat-box"><strong>${escapeHtml(String(s.value))}</strong><span>${escapeHtml(s.label)}</span></div>`).join('')}
    </div>`;
}