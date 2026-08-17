let L = null;

async function loadLeaflet() {
  if (L) return L;
  const leaflet = await import('leaflet');
  await import('leaflet/dist/leaflet.css');
  L = leaflet;
  return L;
}

const css = `
  .bdw-marker {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50% 50% 50% 0;
    background: var(--accent, #e11d48);
    transform: rotate(-45deg);
    box-shadow: 0 4px 10px rgba(0,0,0,.35);
    border: 2px solid #fff;
  }
  .bdw-marker::after {
    content: '';
    width: 10px; height: 10px;
    border-radius: 50%;
    background: #fff;
  }
  .bdw-marker-wrap { transform: rotate(45deg); }
`;

let styleInjected = false;

function ensureStyles() {
  if (styleInjected) return;
  styleInjected = true;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

export function makeMarker(pinColor) {
  ensureStyles();
  return L.divIcon({
    className: 'bdw-marker-wrap',
    html: `<div class="bdw-marker" style="background:${pinColor || 'var(--accent)'}"></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -26],
  });
}

export function baseTileLayer() {
  return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
}

export async function initMap(el, opts = {}) {
  await loadLeaflet();
  const map = L.map(el, {
    scrollWheelZoom: false,
    zoomControl: opts.zoomControl !== false,
  });
  baseTileLayer().addTo(map);
  if (opts.center) {
    map.setView(opts.center, opts.zoom || 12);
  }
  if (opts.clickable) {
    map.on('click', (e) => {
      if (opts.onClick) opts.onClick(e.latlng);
    });
  }
  map.once('focus', () => map.scrollWheelZoom.enable());
  return map;
}

export async function addMarker(map, { lat, lng, title, subtitle, popupHtml }) {
  await loadLeaflet();
  const marker = L.marker([lat, lng], { icon: makeMarker() }).addTo(map);
  if (title || popupHtml) {
    marker.bindPopup(
      `<div class="map-popup"><strong>${title || ''}</strong>${subtitle ? `<span>${subtitle}</span>` : ''}${popupHtml || ''}</div>`
    );
  }
  return marker;
}

export async function fitBounds(map, points, padding = 60) {
  if (!points.length) return;
  const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
  map.fitBounds(bounds, { padding: [padding, padding], maxZoom: 14 });
}