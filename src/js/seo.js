import { config, href } from './config.js';

const TAGS = ['og:title', 'og:description', 'og:image', 'og:type', 'og:url', 'og:site_name', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'];

function ensureTag(prop) {
  let el = document.querySelector(`meta[property="${prop}"], meta[name="${prop}"]`);
  if (!el) {
    el = document.createElement('meta');
    if (prop.startsWith('og:') || prop.startsWith('twitter:')) {
      el.setAttribute(prop.startsWith('og:') ? 'property' : 'name', prop);
    } else {
      el.setAttribute('name', prop);
    }
    document.head.appendChild(el);
  }
  return el;
}

export function setMeta({ title, description, image, type = 'website', routePath = '' }) {
  const base = config.siteUrl;
  const fullTitle = title
    ? `${title} — ${config.appName}`
    : `${config.appName} — ${config.tagline}`;
  document.title = fullTitle;
  ensureTag('description').setAttribute('content', description || '');

  const canonicalPath = routePath || (window.location.pathname + window.location.search);
  const canonicalUrl = base + (canonicalPath.startsWith('/') ? canonicalPath : '/' + canonicalPath);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  const ogUrl = base + (routePath ? (routePath.startsWith('/') ? routePath : '/' + routePath) : window.location.pathname);
  const imageUrl = image || (base + '/og-default.png');

  setContent('og:title', title ? `${title} — ${config.appName}` : fullTitle);
  setContent('og:description', description || '');
  setContent('og:type', type);
  setContent('og:url', ogUrl);
  setContent('og:site_name', config.appName);
  setContent('og:image', imageUrl);
  setContent('twitter:card', 'summary_large_image');
  setContent('twitter:title', title ? `${title} — ${config.appName}` : fullTitle);
  setContent('twitter:description', description || '');
  setContent('twitter:image', imageUrl);
}

function setContent(prop, value) {
  ensureTag(prop).setAttribute('content', value);
}

export function setJsonLd(data) {
  let el = document.getElementById('jsonld-structured');
  if (!el) {
    el = document.createElement('script');
    el.id = 'jsonld-structured';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function clearJsonLd() {
  const el = document.getElementById('jsonld-structured');
  if (el) el.remove();
}

export function breadcrumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function touristAttractionLd(place) {
  const url = href(`/places/${place.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: place.name,
    description: place.short_description || place.description?.slice(0, 300) || '',
    url,
    image: place.cover_image || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: place.district_name || '',
      addressRegion: place.division_name || '',
      addressCountry: 'BD',
    },
    geo:
      place.latitude && place.longitude
        ? { '@type': 'GeoCoordinates', latitude: place.latitude, longitude: place.longitude }
        : undefined,
    isAccessibleForFree: !place.entry_fee,
    category: place.category_name || '',
    touristType: ['domestic', 'international'],
  };
}

export function placeLd(place) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: place.name,
    description: place.short_description || '',
    url: href(`/places/${place.slug}`),
    geo:
      place.latitude && place.longitude
        ? { '@type': 'GeoCoordinates', latitude: place.latitude, longitude: place.longitude }
        : undefined,
  };
}