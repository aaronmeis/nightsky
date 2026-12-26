// Live media enrichment (photos, short NASA MP4 videos, latest Wikipedia summary)
// and authoritative international astronomy organization links.
// All endpoints are public, CORS-enabled, and require zero API keys.

const mediaCache = new Map();

function cleanSearchName(type, item) {
  if (type === 'star') {
    // Strip parenthetical hints like "Alcyone (Pleiades)" -> "Alcyone"
    return item.name.replace(/\s*\(.*?\)\s*/g, '').trim();
  }
  if (type === 'messier') {
    return item.short ? `${item.short} ${item.name.replace(item.short, '').trim()}` : item.name.trim();
  }
  return item.name.trim();
}

export function getSkySurveyPhotoUrl(type, item) {
  if ((type === 'star' || type === 'messier') && typeof item.ra === 'number' && typeof item.dec === 'number') {
    const raDeg = (item.ra * 15).toFixed(4);
    const decDeg = item.dec.toFixed(4);
    const fov = type === 'messier' ? '1.2' : '0.6';
    return {
      url: `https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&ra=${raDeg}&dec=${decDeg}&fov=${fov}&width=640&height=360&projection=TAN&coordsys=icrs&format=jpg&stretch=sqrt`,
      source: 'DSS2 Telescope Survey (CDS)',
      title: `${item.name} sky survey cutout`,
    };
  }
  return null;
}

export function getOrgLinks(type, item, wikiUrl = null) {
  const query = encodeURIComponent(cleanSearchName(type, item));
  const simbadIdent = encodeURIComponent(
    type === 'star'
      ? (item.bayer || cleanSearchName(type, item))
      : type === 'messier'
        ? (item.short || item.name)
        : type === 'constellation'
          ? `${item.name} constellation`
          : item.name
  );
  const iauUrl =
    type === 'constellation'
      ? 'https://www.iau.org/public/themes/constellations/'
      : type === 'planet' || type === 'moon'
        ? 'https://www.iau.org/public/themes/our_solar_system/'
        : 'https://www.iau.org/public/themes/naming_stars/';
  const fallbackWiki =
    wikiUrl ||
    `https://en.wikipedia.org/wiki/${encodeURIComponent(
      (type === 'messier' ? item.name.replace(item.short, '').trim() : cleanSearchName(type, item)).replace(/\s+/g, '_') +
        (type === 'constellation' ? '_(constellation)' : '')
    )}`;

  const links = [
    { label: 'NASA', url: `https://science.nasa.gov/search/?q=${query}`, title: 'Search NASA Science' },
    { label: 'NASA Media', url: `https://images.nasa.gov/search?q=${query}&media=image,video`, title: 'NASA Image & Video Library' },
    { label: 'ESA / Hubble', url: `https://esahubble.org/search/?search_text=${query}`, title: 'Search ESA/Hubble' },
    { label: 'ESO Images', url: 'https://www.eso.org/public/images/', title: 'European Southern Observatory Image Archive' },
    { label: 'IAU', url: iauUrl, title: 'International Astronomical Union' },
    { label: 'Wikipedia', url: fallbackWiki, title: 'Read on Wikipedia' },
  ];

  if (type === 'star' || type === 'messier' || type === 'constellation') {
    links.splice(5, 0, {
      label: 'SIMBAD',
      url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${simbadIdent}`,
      title: 'SIMBAD Astronomical Database',
    });
  }

  if ((type === 'star' || type === 'messier') && typeof item.ra === 'number' && typeof item.dec === 'number') {
    const target = encodeURIComponent(`${(item.ra * 15).toFixed(4)} ${item.dec.toFixed(4)}`);
    const fov = type === 'messier' ? '1.5' : '1.0';
    links.unshift({
      label: 'Aladin Sky',
      url: `https://aladin.cds.unistra.fr/AladinLite/?target=${target}&fov=${fov}`,
      title: 'Open exact coordinates in Aladin Lite interactive telescope viewer',
    });
  }

  return links;
}

async function fetchWikiSummary(type, item, signal) {
  const baseName = cleanSearchName(type, item).replace(/\s+/g, '_');
  const candidates =
    type === 'constellation'
      ? [`${baseName}_(constellation)`, baseName]
      : type === 'planet'
        ? [`${baseName}_(planet)`, baseName]
        : type === 'moon'
          ? ['Moon']
          : type === 'messier'
            ? [item.name.replace(item.short || '', '').trim().replace(/\s+/g, '_'), baseName]
            : [baseName, `${baseName}_(star)`];

  for (const title of candidates) {
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
        { signal }
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data.type === 'disambiguation') continue;
      return {
        extract: typeof data.extract === 'string' ? data.extract : null,
        thumbnail: data.thumbnail?.source || data.originalimage?.source || null,
        url: data.content_urls?.desktop?.page || null,
        source: 'Wikipedia',
      };
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }
  return null;
}

function titleMatchesQuery(title, rawQuery) {
  if (!title) return false;
  const hay = title.toLowerCase();
  const words = rawQuery.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  return words.some((w) => hay.includes(w));
}

async function fetchNasaPhotos(query, signal, limit = 3) {
  const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image&page_size=10`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  const items = data?.collection?.items || [];
  const results = [];
  const seenUrls = new Set();

  for (const entry of items) {
    const meta = entry.data?.[0];
    const preview = entry.links?.find((l) => l.rel === 'preview' && l.href)?.href;
    if (!meta || !preview) continue;
    if (!titleMatchesQuery(meta.title, query)) continue;
    const safeUrl = preview.replace(/^http:\/\//i, 'https://');
    if (seenUrls.has(safeUrl)) continue;
    seenUrls.add(safeUrl);
    results.push({
      kind: 'photo',
      url: safeUrl,
      title: meta.title || query,
      source: 'NASA Image Library',
      pageUrl: `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id)}`,
    });
    if (results.length >= limit) break;
  }
  return results;
}

async function fetchNasaVideo(query, signal) {
  const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=video&page_size=5`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const items = data?.collection?.items || [];

  for (const entry of items) {
    const meta = entry.data?.[0];
    if (!meta || !meta.nasa_id) continue;
    if (!titleMatchesQuery(meta.title, query)) continue;

    // Step 2: fetch NASA asset manifest to get direct mobile-friendly MP4 stream
    const assetRes = await fetch(
      `https://images-api.nasa.gov/asset/${encodeURIComponent(meta.nasa_id)}`,
      { signal }
    );
    if (!assetRes.ok) continue;
    const assetData = await assetRes.json();
    const files = (assetData?.collection?.items || []).map((x) => x.href).filter(Boolean);

    const mp4Url =
      files.find((f) => /~mobile\.mp4$/i.test(f)) ||
      files.find((f) => /~small\.mp4$/i.test(f)) ||
      files.find((f) => /~medium\.mp4$/i.test(f)) ||
      files.find((f) => /\.mp4$/i.test(f) && !/~orig\.mp4$/i.test(f)) ||
      files.find((f) => /\.mp4$/i.test(f));

    if (!mp4Url) continue;
    const poster = entry.links?.find((l) => l.rel === 'preview' && l.href)?.href || null;

    return {
      url: mp4Url.replace(/^http:\/\//i, 'https://'),
      poster: poster ? poster.replace(/^http:\/\//i, 'https://') : null,
      title: meta.title || `${query} — NASA Video`,
      source: 'NASA Video Library',
      pageUrl: `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id)}`,
    };
  }
  return null;
}

export async function fetchObjectMedia(type, item, signal) {
  const key = `${type}:${item.id}`;
  if (mediaCache.has(key)) {
    return mediaCache.get(key);
  }

  const query = cleanSearchName(type, item);
  // Skip NASA search for bare Bayer symbols like "ε UMi" or "δ Boo"
  const isProperName = !/^[α-ωΑ-Ω]/.test(query);

  const tasks = [
    fetchWikiSummary(type, item, signal),
    isProperName ? fetchNasaPhotos(query, signal, 4) : Promise.resolve([]),
    isProperName ? fetchNasaVideo(query, signal) : Promise.resolve(null),
  ];

  const [wikiRes, photoRes, videoRes] = await Promise.allSettled(tasks);

  const wiki = wikiRes.status === 'fulfilled' ? wikiRes.value : null;
  const nasaPhotos = photoRes.status === 'fulfilled' && Array.isArray(photoRes.value) ? photoRes.value : [];
  const nasaVideo = videoRes.status === 'fulfilled' ? videoRes.value : null;
  const surveyPhoto = getSkySurveyPhotoUrl(type, item);

  // Build deduplicated verified gallery (videos + NASA photos + Wikipedia photo + DSS2 telescope cutout)
  const gallery = [];
  const seen = new Set();
  const addItem = (entry) => {
    if (!entry || !entry.url || seen.has(entry.url)) return;
    seen.add(entry.url);
    gallery.push(entry);
  };

  for (const p of nasaPhotos) addItem(p);
  if (wiki?.thumbnail) {
    addItem({
      kind: 'photo',
      url: wiki.thumbnail.replace(/^http:\/\//i, 'https://'),
      source: wiki.source,
      title: query,
      pageUrl: wiki.url,
    });
  }
  if (surveyPhoto) {
    addItem({
      kind: 'photo',
      url: surveyPhoto.url,
      source: surveyPhoto.source,
      title: surveyPhoto.title,
      pageUrl: null,
    });
  }
  if (nasaVideo?.url) {
    addItem({
      kind: 'video',
      url: nasaVideo.url,
      poster: nasaVideo.poster || null,
      source: nasaVideo.source,
      title: nasaVideo.title,
      pageUrl: nasaVideo.pageUrl,
    });
  }

  const photo = gallery.find((g) => g.kind === 'photo') || null;

  const result = {
    photo,
    video: nasaVideo,
    gallery,
    extract: wiki?.extract || null,
    wikiUrl: wiki?.url || null,
    links: getOrgLinks(type, item, wiki?.url || null),
  };

  // Cache only if not aborted
  if (!signal?.aborted) {
    mediaCache.set(key, result);
  }
  return result;
}
