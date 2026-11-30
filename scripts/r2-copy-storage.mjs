// ==========================================
// Copy existing Supabase Storage public buckets (`memes`; share cards stay private on Supabase)
// to Cloudflare R2.
//
// Usage:
//   node scripts/r2-copy-storage.mjs            # dry-run (default): lists only, writes nothing
//   node scripts/r2-copy-storage.mjs --dry-run  # explicit dry-run
//   node scripts/r2-copy-storage.mjs --apply    # copy missing objects to R2
//
// Required env:
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   R2_ACCOUNT_ID
//   R2_ACCESS_KEY_ID
//   R2_SECRET_ACCESS_KEY
//   R2_BUCKET_MEMES
//   R2_PUBLIC_BASE_URL  (e.g. https://img.thememes.net; never *.r2.dev)
// ==========================================
import process from 'node:process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { createObjectStore } from '../supabase/functions/_shared/objectStore.js';

// Share cards stay in their private Supabase bucket (T-039 review), so only `memes` is copied.
export const SOURCE_BUCKETS = ['memes'];

// Legal (T-039): only copy files a live row still points at, so files left behind by earlier
// takedowns or account deletions are never republished on R2.
export const LIVE_SOURCES = [
  { table: 'memes', columns: ['image_url', 'poster_url', 'base_image_url'], filter: (q) => q.neq('status', 'removed') },
  { table: 'battles', columns: ['image_url'] },
  { table: 'caption_battle_winners', columns: ['image_url'] }
];

export function liveKeysFromRows(rows, columns, supabaseUrl) {
  const prefix = `${String(supabaseUrl || '').replace(/\/+$/, '')}/storage/v1/object/public/memes/`;
  const keys = new Set();
  for (const row of rows || []) {
    for (const col of columns) {
      const v = row?.[col];
      if (typeof v !== 'string' || !v.startsWith(prefix)) continue;
      const key = decodeURIComponent(v.slice(prefix.length).split(/[?#]/)[0]);
      if (key && !key.includes('..')) keys.add(key);
    }
  }
  return keys;
}

async function collectLiveKeys(admin, supabaseUrl) {
  const all = new Set();
  for (const { table, columns, filter } of LIVE_SOURCES) {
    for (let offset = 0; ; offset += 1000) {
      let q = admin.from(table).select(columns.join(', '));
      if (filter) q = filter(q);
      const { data, error } = await q.range(offset, offset + 999);
      if (error) throw new Error(`Failed reading ${table}: ${error.message || error}`);
      for (const k of liveKeysFromRows(data, columns, supabaseUrl)) all.add(k);
      if (!data || data.length < 1000) break;
    }
  }
  return all;
}

export function parseCopyArgs(argv = []) {
  let hasDryRun = false;
  let hasApply = false;
  let help = false;
  for (const arg of argv) {
    if (arg === '--dry-run') hasDryRun = true;
    else if (arg === '--apply') hasApply = true;
    else if (arg === '--help' || arg === '-h') help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (hasDryRun && hasApply) {
    throw new Error('Cannot pass both --dry-run and --apply');
  }
  return {
    dryRun: !hasApply,
    apply: hasApply,
    help
  };
}

export function targetKeyFor(bucket, objectPath) {
  const clean = String(objectPath ?? '').replace(/^\/+/, '');
  if (!clean) throw new Error('Empty object path');
  return bucket === 'share-cards' ? `share-cards/${clean}` : clean;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GiB`;
}

async function listBucketObjects(admin, bucket) {
  const files = [];
  const queue = [''];
  while (queue.length > 0) {
    const prefix = queue.shift();
    let offset = 0;
    const limit = 1000;
    while (true) {
      const { data, error } = await admin.storage.from(bucket).list(prefix, {
        limit,
        offset,
        sortBy: { column: 'name', order: 'asc' }
      });
      if (error) {
        throw new Error(`Failed to list ${bucket}/${prefix}: ${error.message || error}`);
      }
      const rows = Array.isArray(data) ? data : [];
      for (const entry of rows) {
        if (!entry?.name || entry.name === '.emptyFolderPlaceholder') continue;
        const fullPath = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.id === null) {
          queue.push(fullPath);
        } else {
          files.push({
            bucket,
            path: fullPath,
            targetKey: targetKeyFor(bucket, fullPath),
            size: Number(entry.metadata?.size) || 0,
            contentType: entry.metadata?.mimetype || 'application/octet-stream'
          });
        }
      }
      if (rows.length < limit) break;
      offset += limit;
    }
  }
  return files;
}

function hasR2Env(env) {
  return Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET_MEMES &&
      env.R2_PUBLIC_BASE_URL
  );
}

async function main() {
  let opts;
  try {
    opts = parseCopyArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[r2-copy-storage] ${err.message}`);
    process.exit(1);
  }

  if (opts.help) {
    console.log('Usage: node scripts/r2-copy-storage.mjs [--dry-run | --apply]');
    console.log('  --dry-run  (default) list objects in memes without writing');
    console.log('  --apply    copy objects missing in R2 (idempotent via HEAD check)');
    process.exit(0);
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) {
    console.error('[r2-copy-storage] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
    process.exit(1);
  }

  const r2Configured = hasR2Env(process.env);
  if (opts.apply && !r2Configured) {
    console.error(
      '[r2-copy-storage] --apply requires R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_MEMES, and R2_PUBLIC_BASE_URL.'
    );
    process.exit(1);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const r2Store = r2Configured
    ? createObjectStore({ env: process.env, backend: 'r2' }) // copy only writes; the purge guard is for live takedowns
    : null;

  console.log(`[r2-copy-storage] Mode: ${opts.apply ? 'APPLY (writes to R2)' : 'DRY-RUN (no writes)'}`);
  const liveKeys = await collectLiveKeys(admin, supabaseUrl);
  console.log(`[r2-copy-storage] ${liveKeys.size} file(s) referenced by live memes/battles`);
  let totalOrphans = 0;
  let totalOrphanBytes = 0;

  let totalListed = 0;
  let totalListedBytes = 0;
  let totalSkipped = 0;
  let totalSkippedBytes = 0;
  let totalCopied = 0;
  let totalCopiedBytes = 0;
  let totalErrors = 0;

  for (const bucket of SOURCE_BUCKETS) {
    const items = await listBucketObjects(admin, bucket);
    let bucketBytes = 0;
    for (const item of items) bucketBytes += item.size;
    console.log(`\n[bucket:${bucket}] Found ${items.length} object(s) (${formatBytes(bucketBytes)})`);

    for (const item of items) {
      if (!liveKeys.has(item.path)) {
        totalOrphans += 1;
        totalOrphanBytes += item.size;
        console.log(`  SKIP (not used by any live row): ${bucket}/${item.path}`);
        continue;
      }
      totalListed += 1;
      totalListedBytes += item.size;

      if (r2Store) {
        const headRes = await r2Store.head(item.targetKey);
        if (headRes.exists) {
          totalSkipped += 1;
          totalSkippedBytes += item.size;
          console.log(`  SKIP (exists in R2): ${bucket}/${item.path} -> ${item.targetKey} (${item.size} B)`);
          continue;
        }
      }

      if (opts.dryRun) {
        console.log(`  WOULD COPY: ${bucket}/${item.path} -> ${item.targetKey} (${item.size} B, ${item.contentType})`);
        continue;
      }

      const { data: blob, error: dlErr } = await admin.storage.from(bucket).download(item.path);
      if (dlErr || !blob) {
        totalErrors += 1;
        console.error(`  ERROR download ${bucket}/${item.path}: ${dlErr?.message || 'empty response'}`);
        continue;
      }
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const contentType = item.contentType || blob.type || 'application/octet-stream';
      const putRes = await r2Store.put(item.targetKey, bytes, contentType);
      if (!putRes.ok) {
        totalErrors += 1;
        console.error(`  ERROR upload ${item.targetKey}: ${putRes.error?.message || 'failed'}`);
        continue;
      }
      totalCopied += 1;
      totalCopiedBytes += bytes.byteLength;
      console.log(`  COPIED: ${bucket}/${item.path} -> ${item.targetKey} (${bytes.byteLength} B)`);
    }
  }

  console.log('\n[r2-copy-storage] Summary:');
  console.log(`  Not copied (removed/orphaned): ${totalOrphans} object(s), ${formatBytes(totalOrphanBytes)}`);
  console.log(`  Listed:  ${totalListed} object(s), ${formatBytes(totalListedBytes)} (${totalListedBytes} B)`);
  if (r2Store) {
    console.log(`  Skipped: ${totalSkipped} object(s), ${formatBytes(totalSkippedBytes)} (${totalSkippedBytes} B)`);
  }
  if (opts.apply) {
    console.log(`  Copied:  ${totalCopied} object(s), ${formatBytes(totalCopiedBytes)} (${totalCopiedBytes} B)`);
    console.log(`  Errors:  ${totalErrors}`);
  } else {
    const wouldCopy = totalListed - totalSkipped;
    const wouldCopyBytes = totalListedBytes - totalSkippedBytes;
    console.log(`  To copy: ${wouldCopy} object(s), ${formatBytes(wouldCopyBytes)} (${wouldCopyBytes} B)`);
  }

  if (totalErrors > 0) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`[r2-copy-storage] Fatal: ${err?.message || err}`);
    process.exit(1);
  });
}
