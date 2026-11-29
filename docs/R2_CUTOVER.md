# Cloudflare R2 Storage Cutover Runbook

This runbook moves public meme media (`memes`, `battles/`, and cached `share-cards`) from Supabase Storage to Cloudflare R2 served from `https://img.thememes.net`, controlled by the `STORAGE_BACKEND` environment variable (`supabase` | `r2`, defaulting to `supabase`).

**What stays on Supabase:** Postgres, Auth, RLS, Edge Functions, and the private `quarantine` bucket (browser uploads and held/removed moderation objects).

---

## Cutover Order

1. **Create Cloudflare R2 bucket, custom domain, and API token**
   - In the Cloudflare dashboard, create the R2 bucket (for example `thememes-media`).
   - Attach the custom domain `img.thememes.net` to that bucket (do **not** enable or use a public `r2.dev` URL).
   - Create an R2 API token scoped **only** to this bucket with **Object Read & Write** permissions, and record `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`.

2. **Set Edge Function secrets on Supabase**
   - Keep `STORAGE_BACKEND=supabase` (or unset) while preparing:
     - `R2_ACCOUNT_ID`
     - `R2_ACCESS_KEY_ID`
     - `R2_SECRET_ACCESS_KEY`
     - `R2_BUCKET_MEMES` (e.g. `thememes-media`)
     - `R2_PUBLIC_BASE_URL` (`https://img.thememes.net`)

3. **Merge Claude's follow-up and apply the database migration**
   - Claude's follow-up updates the CSP (`index.html`, `vercel.json`), frontend/OG media URL allow-lists (`src/utils/securityGuard.js`, `api/meme-og.js`), and cleanup/moderation helpers, plus the Postgres migration allowing `https://img.thememes.net/...` in the `memes` and `battles` URL CHECK constraints.
   - Apply that migration to production **before** switching `STORAGE_BACKEND=r2` or rewriting existing URLs.

4. **Deploy the updated Edge Functions**
   - Deploy `publish-meme`, `battle-image`, and `share-card` (plus any functions updated in Claude's follow-up such as `moderate` / `delete-account`).
   - Verify uploads still work with `STORAGE_BACKEND` defaulting to `supabase`.

5. **Copy existing objects from Supabase Storage to R2**
   - With `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and the `R2_*` variables exported locally:
     - Run the dry-run first (writes nothing):
       ```bash
       node scripts/r2-copy-storage.mjs
       ```
     - Inspect the counts/bytes, then copy missing objects (idempotent via `HEAD` check; `share-cards` objects are copied under `share-cards/`):
       ```bash
       node scripts/r2-copy-storage.mjs --apply
       ```

6. **Flip the switch (`STORAGE_BACKEND=r2`)**
   - Set the Edge Function secret `STORAGE_BACKEND=r2` on Supabase.
   - Smoke-test: publish a meme, upload a battle image, and open a `/m/<id>` share card URL to confirm new files write to R2 and serve from `https://img.thememes.net/...` with `Cache-Control: public, max-age=31536000, immutable`.

7. **Watch for 48 hours**
   - Monitor Supabase Storage egress, Edge Function logs (`publish-meme`, `battle-image`, `share-card`), Cloudflare R2 analytics, and image loading on the live site for 48 hours.

8. **Optional: rewrite existing database URLs to R2**
   - Once 48 hours look clean (and only after the migration from step 3 is live), preview the rewrite of old Supabase Storage URLs in `memes` (`image_url`, `poster_url`, `base_image_url`) and `battles` (`image_url`):
     ```bash
     node scripts/r2-rewrite-urls.mjs
     ```
   - To apply in batches of 100:
     ```bash
     node scripts/r2-rewrite-urls.mjs --apply
     ```

---

## Rollback

If anything breaks after flipping the switch:

1. Set the Edge Function secret back to `STORAGE_BACKEND=supabase` (or unset it).
2. Old files in Supabase Storage (`memes` and `share-cards`) are **not** deleted during cutover, so existing URLs continue serving immediately and new uploads return to Supabase Storage with zero downtime.
3. If step 8 (`r2-rewrite-urls.mjs --apply`) was already run, rows written after step 6 point to `https://img.thememes.net/...` — keep `img.thememes.net` serving read-only until those rows are copied or rewritten back if needed.
