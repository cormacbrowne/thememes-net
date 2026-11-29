// ==========================================
// Rewrite existing Supabase Storage public URLs in Postgres (`memes` and `battles`)
// to the R2 custom domain (`R2_PUBLIC_BASE_URL`).
//
// IMPORTANT: Run this ONLY AFTER Claude's migration updating the DB CHECK constraints
// (`memes_*_own_storage_check` and `battles_image_url_check`) has been applied.
//
// Usage:
//   node scripts/r2-rewrite-urls.mjs            # dry-run (default): prints planned rewrites
//   node scripts/r2-rewrite-urls.mjs --dry-run  # explicit dry-run
//   node scripts/r2-rewrite-urls.mjs --apply    # update rows in batches of 100
//
// Required env:
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   R2_PUBLIC_BASE_URL  (e.g. https://img.thememes.net; never *.r2.dev)
// ==========================================
import process from 'node:process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { normalizePublicBaseUrl } from '../supabase/functions/_shared/objectStore.js';

export const BATCH_SIZE = 100;

export const REWRITE_TARGETS = [
  { table: 'memes', columns: ['image_url', 'poster_url', 'base_image_url'] },
  { table: 'battles', columns: ['image_url'] },
  // Winners copy battles.image_url when a battle closes (primary key is battle_date).
  { table: 'caption_battle_winners', columns: ['image_url'], key: 'battle_date' }
];

export function parseRewriteArgs(argv = []) {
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

export function supabasePublicMemesPrefix(supabaseUrl) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('SUPABASE_URL is required');
  return `${base}/storage/v1/object/public/memes/`;
}

export function rewriteUrl(value, oldPrefix, newBase) {
  if (typeof value !== 'string' || !value.startsWith(oldPrefix)) return null;
  const key = value.slice(oldPrefix.length);
  if (!key || key.includes('..')) return null;
  return `${newBase}/${key}`;
}

export function planRowRewrite(row, columns, oldPrefix, newBase) {
  if (!row || !row.id) return null;
  const patch = {};
  const changes = [];
  for (const col of columns) {
    const next = rewriteUrl(row[col], oldPrefix, newBase);
    if (next) {
      patch[col] = next;
      changes.push({ column: col, from: row[col], to: next });
    }
  }
  if (!changes.length) return null;
  return { id: row.id, patch, changes };
}

async function fetchMatchingRows(admin, table, columns, oldPrefix, key = 'id') {
  const selectCols = [key === 'id' ? 'id' : `id:${key}`, ...columns].join(', ');
  const orFilter = columns.map((col) => `${col}.like.${oldPrefix}*`).join(',');
  const rows = [];
  let offset = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await admin
      .from(table)
      .select(selectCols)
      .or(orFilter)
      .order(key, { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) {
      throw new Error(`Failed querying ${table}: ${error.message || error}`);
    }
    const page = Array.isArray(data) ? data : [];
    rows.push(...page);
    if (page.length < pageSize) break;
    offset += pageSize;
  }
  return rows;
}

async function main() {
  let opts;
  try {
    opts = parseRewriteArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[r2-rewrite-urls] ${err.message}`);
    process.exit(1);
  }

  if (opts.help) {
    console.log('Usage: node scripts/r2-rewrite-urls.mjs [--dry-run | --apply]');
    console.log('  --dry-run  (default) print planned URL rewrites without writing');
    console.log('  --apply    update matching rows in batches of 100');
    process.exit(0);
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r2PublicRaw = (process.env.R2_PUBLIC_BASE_URL || '').trim();
  if (!supabaseUrl || !serviceKey || !r2PublicRaw) {
    console.error('[r2-rewrite-urls] Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or R2_PUBLIC_BASE_URL.');
    process.exit(1);
  }

  const oldPrefix = supabasePublicMemesPrefix(supabaseUrl);
  const newBase = normalizePublicBaseUrl(r2PublicRaw);
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  console.log(`[r2-rewrite-urls] Mode: ${opts.apply ? 'APPLY (batches of 100)' : 'DRY-RUN (no writes)'}`);
  console.log(`[r2-rewrite-urls] From: ${oldPrefix}`);
  console.log(`[r2-rewrite-urls] To:   ${newBase}/`);

  let totalRows = 0;
  let totalCols = 0;
  let totalUpdated = 0;
  let totalErrors = 0;

  for (const { table, columns, key = 'id' } of REWRITE_TARGETS) {
    const rows = await fetchMatchingRows(admin, table, columns, oldPrefix, key);
    const plans = rows
      .map((row) => planRowRewrite(row, columns, oldPrefix, newBase))
      .filter(Boolean);

    const colCount = plans.reduce((acc, p) => acc + p.changes.length, 0);
    totalRows += plans.length;
    totalCols += colCount;
    console.log(`\n[table:${table}] ${plans.length} row(s), ${colCount} column(s) to rewrite`);

    if (opts.dryRun) {
      for (const plan of plans) {
        for (const ch of plan.changes) {
          console.log(`  ${table}.${plan.id}.${ch.column}: ${ch.from} -> ${ch.to}`);
        }
      }
      continue;
    }

    for (let i = 0; i < plans.length; i += BATCH_SIZE) {
      const batch = plans.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map((plan) => admin.from(table).update(plan.patch).eq(key, plan.id))
      );
      let batchOk = 0;
      for (let j = 0; j < results.length; j += 1) {
        if (results[j].error) {
          totalErrors += 1;
          console.error(`  ERROR ${table}.${batch[j].id}: ${results[j].error.message}`);
        } else {
          batchOk += 1;
          totalUpdated += 1;
        }
      }
      console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1}: updated ${batchOk}/${batch.length} row(s)`);
    }
  }

  console.log('\n[r2-rewrite-urls] Summary:');
  console.log(`  Matched rows:    ${totalRows}`);
  console.log(`  Matched columns: ${totalCols}`);
  if (opts.apply) {
    console.log(`  Updated rows:    ${totalUpdated}`);
    console.log(`  Errors:          ${totalErrors}`);
  }

  if (totalErrors > 0) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`[r2-rewrite-urls] Fatal: ${err?.message || err}`);
    process.exit(1);
  });
}
