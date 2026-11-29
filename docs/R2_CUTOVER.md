# Cloudflare R2 Storage Cutover Runbook (T-039)

This runbook moves public meme media (the `memes` bucket, including `battles/`) from Supabase Storage to Cloudflare R2, served from `https://img.thememes.net`. The `STORAGE_BACKEND` Edge Function secret controls it (`supabase` | `r2`; unset means `supabase`).

**What stays on Supabase:** Postgres, Auth, RLS, Edge Functions, the private `quarantine` bucket (browser uploads, held videos, removed files kept for appeals) and the private `share-cards` render cache. Share cards are never put in the public R2 bucket.

**Takedowns:** `moderate` and `delete-account` delete a file from Supabase **and** from R2 (whenever R2 is configured), whichever way the switch is set. They also purge the Cloudflare edge cache. `CF_ZONE_ID` + `CF_PURGE_TOKEN` are **required** before the switch: with `STORAGE_BACKEND=r2` and no purge token, uploads refuse to run (legal condition, Online Safety Act "swift" takedown). If a purge fails, it is logged as `cache_purge_failed`, and the moderator sees a warning with the URL to purge by hand in Cloudflare. R2 objects are served with `Cache-Control: public, max-age=3600, s-maxage=86400`. So:
- with the purge token set, a removed image is gone from the edge at once, and from a viewer's own browser within 1 hour;
- if a purge fails, the edge can keep that image for up to 1 day, so purge it by hand straight away.

---

## Cutover Order

1. **Cloudflare (Cormac)**
   - Card on file + a billing alert. Create R2 bucket `thememes-media`.
   - Attach custom domain `img.thememes.net` to the bucket. Keep the public `r2.dev` URL **disabled**.
   - Bucket CORS: allow `GET`/`HEAD` from `https://thememes.net` and `https://www.thememes.net`. The Meme Forge and share flows load images into a canvas.
   - Create an R2 API token scoped **only** to this bucket, with **Object Read & Write**.
   - Create a Cloudflare API token with **Zone → Cache Purge** on the `thememes.net` zone only. Note the zone ID.

2. **Edge Function secrets on Supabase.** Keep `STORAGE_BACKEND` unset while preparing, and set:
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET_MEMES` (`thememes-media`)
   - `R2_PUBLIC_BASE_URL` (`https://img.thememes.net`)
   - `CF_ZONE_ID`, `CF_PURGE_TOKEN`

   The store is built lazily. A wrong R2 value shows up as a failed upload/delete in the logs; it does not crash the functions at boot.

3. **Apply the migration** `supabase/migrations/20261129120000_t039_r2_media_urls.sql` (Cormac's go). It lets `memes` and `battles` URL columns also hold `https://img.thememes.net/…`. It must be live **before** step 6.

4. **Deploy the Edge Functions** `publish-meme`, `battle-image`, `share-card`, `moderate`, `delete-account` (Cormac's go for the moderation/security ones). With the switch still on `supabase`, nothing changes. Publish one test meme to confirm.

5. **Copy existing objects to R2.** Export `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and the `R2_*` variables locally.
   ```bash
   node scripts/r2-copy-storage.mjs          # dry run: lists counts and total bytes, writes nothing
   ```
   The script only copies files that a live meme, battle or battle winner still points at. Files left over from earlier takedowns or deleted accounts are listed as "not used by any live row" and are **not** copied (legal condition). **Check the byte total first.** The copy downloads every file from Supabase, which counts against the 5 GB/month free egress. If the total plus this month's egress so far is near 5 GB, wait for the next billing cycle or copy in parts. Then:
   ```bash
   node scripts/r2-copy-storage.mjs --apply  # skips objects R2 already has (safe to re-run)
   ```

6. **Flip the switch:** set `STORAGE_BACKEND=r2`. From this moment **new** rows point at `https://img.thememes.net/…` (whether or not step 8 is ever run). Smoke-test:
   - publish a meme, then check its URL and `Cache-Control` header;
   - schedule a battle image;
   - open a `/m/<id>` share card;
   - remove a test meme and confirm its image URL 404s within a minute.

7. **Watch for 48 hours:** Supabase egress, Edge Function logs, R2 analytics (Class B reads; 10M/month free), and images on the live site.

8. **Optional: rewrite old URLs to R2.** This covers `memes` (`image_url`, `poster_url`, `base_image_url`), `battles.image_url` and `caption_battle_winners.image_url`.
   ```bash
   node scripts/r2-rewrite-urls.mjs          # dry run
   node scripts/r2-rewrite-urls.mjs --apply  # batches of 100 (Cormac's go: production data change)
   ```

---

## Rollback

1. Set `STORAGE_BACKEND=supabase` (or unset it). New uploads go back to Supabase straight away.
2. Old files in Supabase Storage are **not** deleted by the cutover, so old Supabase URLs keep working.
3. Rows created while the switch was on `r2` (step 6 onward), and any rows rewritten in step 8, point at `https://img.thememes.net/…`. Keep the R2 bucket and custom domain serving until those rows are copied back and rewritten, or the files would break.
4. Takedowns keep working after a rollback, because deletes always hit both stores while the R2 secrets are set. Do not remove the R2 secrets while any row still points at `img.thememes.net`.
