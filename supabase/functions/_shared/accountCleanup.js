// Pure helper for extracting storage object keys from public bucket URLs (task 33.11).
// T-039: `memes` objects may also be served from the R2 custom domain under the same keys.

export const R2_MEDIA_ORIGIN = 'https://img.thememes.net';

export function extractStorageObjectPath(rawUrl, bucket = 'memes') {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let key = null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = rawUrl.indexOf(marker);
  if (idx !== -1) {
    key = rawUrl.slice(idx + marker.length);
  } else if (bucket === 'memes' && rawUrl.startsWith(`${R2_MEDIA_ORIGIN}/`)) {
    key = rawUrl.slice(R2_MEDIA_ORIGIN.length + 1);
  }
  if (key === null) return null;
  key = key.split(/[?#]/)[0].trim();
  if (!key || key.includes('..') || key.startsWith('share-cards/')) return null;
  return decodeURIComponent(key);
}

export function collectUserStoragePaths(memeRows = []) {
  const paths = new Set();
  for (const row of memeRows) {
    if (!row || typeof row !== 'object') continue;
    for (const col of [row.image_url, row.poster_url, row.base_image_url]) {
      const key = extractStorageObjectPath(col, 'memes');
      if (key) paths.add(key);
    }
  }
  return Array.from(paths);
}
