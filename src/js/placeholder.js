const STYLES = {
  beach: { g: ['#0ea5e9', '#0369a1'], icon: '🏖️' },
  hills: { g: ['#16a34a', '#14532d'], icon: '🏔️' },
  mountains: { g: ['#16a34a', '#14532d'], icon: '⛰️' },
  waterfall: { g: ['#38bdf8', '#0c4a6e'], icon: '💧' },
  historical: { g: ['#b45309', '#713f12'], icon: '🏛️' },
  archaeological: { g: ['#a16207', '#713f12'], icon: '🏺' },
  forest: { g: ['#15803d', '#052e16'], icon: '🌲' },
  lake: { g: ['#0ea5e9', '#164e63'], icon: '🚣' },
  island: { g: ['#0891b2', '#134e4a'], icon: '🏝️' },
  river: { g: ['#2563eb', '#1e3a8a'], icon: '🏞️' },
  'tea-garden': { g: ['#65a30d', '#3f6212'], icon: '🍃' },
  religious: { g: ['#7c3aed', '#4c1d95'], icon: '🕌' },
  cultural: { g: ['#c026d3', '#701a75'], icon: '🎭' },
  wildlife: { g: ['#ca8a04', '#713f12'], icon: '🦌' },
  adventure: { g: ['#ea580c', '#9a3412'], icon: '🧗' },
  museum: { g: ['#334155', '#0f172a'], icon: '🏛️' },
  family: { g: ['#f97316', '#c2410c'], icon: '🎡' },
  'eco-tourism': { g: ['#4d7c0f', '#365314'], icon: '🌿' },
  nature: { g: ['#059669', '#065f46'], icon: '🌿' },
  default: { g: ['#0c6b3f', '#0a2e20'], icon: '🇧🇩' },
};

function pickStyle(categorySlug) {
  return STYLES[categorySlug] || STYLES.default;
}

export function placeholderImage(name, categorySlug, opts = {}) {
  const { width = 1200, height = 900 } = opts;
  const style = pickStyle(categorySlug);
  const label = (name || 'Bangladesh').replace(/[<>&"]/g, '');
  const safeLabel = label.length > 40 ? label.slice(0, 40) + '…' : label;
  const wave = categorySlug === 'beach' || categorySlug === 'island';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${style.g[0]}"/>
      <stop offset="1" stop-color="${style.g[1]}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  ${wave ? `<path d="M0 ${height * 0.62} Q ${width * 0.25} ${height * 0.55} ${width * 0.5} ${height * 0.62} T ${width} ${height * 0.62} V ${height} H 0 Z" fill="rgba(255,255,255,0.16)"/>
  <path d="M0 ${height * 0.75} Q ${width * 0.3} ${height * 0.66} ${width * 0.6} ${height * 0.75} T ${width} ${height * 0.75} V ${height} H 0 Z" fill="rgba(255,255,255,0.2)"/>` : ''}
  <circle cx="${width * 0.5}" cy="${height * 0.42}" r="${Math.min(width, height) * 0.14}" fill="rgba(255,255,255,0.16)"/>
  <text x="${width * 0.5}" y="${height * 0.46}" font-size="${Math.min(width, height) * 0.24}" text-anchor="middle">${style.icon}</text>
  <text x="${width * 0.5}" y="${height * 0.86}" font-size="${Math.min(width, height) * 0.055}" font-family="Inter, system-ui, sans-serif" font-weight="600" fill="rgba(255,255,255,0.95)" text-anchor="middle">${safeLabel}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function placeholderFor(place, opts) {
  return placeholderImage(place?.name, place?.category_slug, opts);
}