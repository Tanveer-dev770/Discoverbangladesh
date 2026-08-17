// Fetches a real, freely-licensed photo (Wikimedia) for every seed place and
// injects `cover_image` into the place data files.
//   node scripts/fetch-place-images.mjs          -> resolve + write images
//   node scripts/fetch-place-images.mjs --dry    -> resolve only, print coverage
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_FILE = join(ROOT, 'scripts', 'place-images-cache.json');
const DATA_FILES = ['places-part1.js', 'places-part2.js', 'places-part3.js'];
const TARGET_WIDTH = 1280;
const CONCURRENCY = 4;
const MAX_COMMONS_TRIES = 3;

const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const UA = 'DiscoverBangladesh/1.0 (image enrichment script; contact hello@discoverbangladesh.dev)';

const cache = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, 'utf8')) : {};

async function getJSON(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function scaledThumb(sourceUrl) {
  if (!sourceUrl || typeof sourceUrl !== 'string') return null;
  const base = String(sourceUrl).split('?')[0];
  const m = base.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/(?:commons|en|bn)\/(?:thumb\/)?[^/]+\/[^/]+)\/(.+)$/);
  if (!m) return base.startsWith('http') && /\.(jpe?g|png|webp)$/i.test(base) ? base : null;
  const prefix = m[1];
  const rest = m[2];
  const first = rest.split('/')[0];
  if (!/\.(jpe?g|png|webp)$/i.test(first)) return null;
  const isThumb = base.includes('/thumb/');
  const afterWiki = base.indexOf('/wikipedia/') + '/wikipedia/'.length;
  const repoEnd = base.indexOf('/', afterWiki); // end of the repository segment (commons/en/bn)
  const repo = prefix.slice(0, repoEnd);
  const dirs = prefix.slice(repoEnd);
  const normDirs = isThumb ? dirs : `/thumb${dirs}`;
  return `${repo}${normDirs}/${first}/${TARGET_WIDTH}px-${first}`;
}

async function fromWikipedia(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const json = await getJSON(url);
  const src = json?.originalimage?.source || json?.thumbnail?.source;
  if (!src) return null;
  return scaledThumb(src);
}

async function fromCommons(term, exact = false) {
  const search = exact ? `intitle:${term}` : term;
  const q = `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrsearch=${encodeURIComponent(search)}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url%7Csize%7Cmime&iiurlwidth=${TARGET_WIDTH}`;
  const json = await getJSON(q);
  const pages = json?.query?.pages || [];
  const hit = pages.find((p) => {
    const info = p?.imageinfo?.[0];
    return info && IMAGE_MIME.includes(info.mime) && (info.width || 0) >= 800;
  });
  const info = hit?.imageinfo?.[0];
  if (!info) return null;
  return info.thumburl || info.url;
}

async function resolvePlace(place) {
  if (cache[place.slug]) return cache[place.slug];
  let url = null;
  const titles = [place.name, `${place.name} Bangladesh`].filter(Boolean);
  for (const t of titles) {
    try {
      url = scaledThumb(await fromWikipedia(t));
      if (url) break;
    } catch { /* try next */ }
  }
  if (!url) {
    const terms = [place.name, place.bn_name, `${place.name} ${place.district || ''}`, `${place.name} Bangladesh`].filter(Boolean);
    for (let i = 0; i < terms.length && !url; i++) {
      try {
        url = scaledThumb(await fromCommons(terms[i]));
      } catch { /* try next */ }
      if (!url) {
        try {
          url = scaledThumb(await fromCommons(terms[i], true));
        } catch { /* try next */ }
      }
    }
  }
  cache[place.slug] = url && /^https?:\/\//.test(url) ? url : null;
  return cache[place.slug];
}

async function stripImages() {
  for (const f of DATA_FILES) {
    const p = join(ROOT, 'src', 'data', f);
    let src = readFileSync(p, 'utf8');
    const before = (src.match(/cover_image:/g) || []).length;
    src = src.replace(/(slug: '[^']+',)(\s*cover_image: '[^']*',\s*)*/g, '$1');
    writeFileSync(p, src);
    console.log(`Cleaned ${f}: removed ${before} cover_image field(s)`);
  }
}

async function main() {
  if (process.argv.includes('--clean')) {
    await stripImages();
    return;
  }
  const dry = process.argv.includes('--dry');
  const { seedPlacesList } = await import(pathToFileURL(join(ROOT, 'src', 'data', 'seed-data.js')).href);
  console.log(`Resolving images for ${seedPlacesList.length} places...`);

  let idx = 0;
  async function worker() {
    while (idx < seedPlacesList.length) {
      const place = seedPlacesList[idx++];
      const url = await resolvePlace(place);
      const tag = url ? `OK   ${url.slice(0, 60)}` : 'MISS';
      console.log(`${tag.padEnd(64)} ${place.slug}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  if (!dry) writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  const withImg = seedPlacesList.filter((p) => cache[p.slug]);
  console.log(`\nCoverage: ${withImg.length}/${seedPlacesList.length} places have images.`);

  if (dry || !withImg.length) return;

  for (const f of DATA_FILES) {
    let src = readFileSync(join(ROOT, 'src', 'data', f), 'utf8');
    for (const place of seedPlacesList) {
      const url = cache[place.slug];
      if (!url) continue;
      const needle = `slug: '${place.slug}', name:`;
      if (!src.includes(needle)) {
        console.warn(`  ! slug not found in ${f}: ${place.slug}`);
        continue;
      }
      src = src.split(needle).join(`slug: '${place.slug}', cover_image: '${url}', name:`);
    }
    writeFileSync(join(ROOT, 'src', 'data', f), src);
    console.log(`Updated ${f}`);
  }
  console.log('\nDone.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});