# Handoff H-20261129-02: Move public image storage to Cloudflare R2 (T-039)

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `../thememes-net-gemini` on `gemini/r2-storage-move`

---
### Copy from here

You are working on thememes.net. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them.

**Goal:** Public images (Supabase Storage bucket `memes`, including `battles/`, and the `share-cards` bucket) are about to move to Cloudflare R2, served from `https://img.thememes.net`, so a traffic spike can't use up Supabase's free egress. Build the storage layer behind an env switch `STORAGE_BACKEND=supabase|r2`, defaulting to `supabase`. With the default, behaviour must not change at all. Supabase stays for Postgres, auth, RLS and Edge Functions. The `quarantine` bucket stays on Supabase: browser uploads go there and that does not change.

**You may change only these files:**
- `supabase/functions/_shared/objectStore.js` (new)
- `supabase/functions/publish-meme/index.ts` (only the step that copies an approved file from quarantine to public, and the public URL it builds, near line 108; quarantine calls stay as they are)
- `supabase/functions/battle-image/index.ts` (upload + public URL, around lines 46-48)
- `supabase/functions/share-card/index.ts` (`PUBLIC_PREFIX` ~line 32, `CARD_BUCKET` ~line 94)
- `scripts/r2-copy-storage.mjs` (new)
- `scripts/r2-rewrite-urls.mjs` (new)
- `tests/storageStub.js`
- `tests/unit/objectStore.unit.mjs` (new)
- `.env.example`
- `docs/R2_CUTOVER.md` (new)

**Do not touch:** everything else, especially `src/utils/publishMeme.js`, `index.html`, `vercel.json` (CSP), `supabase/functions/moderate/`, `supabase/functions/delete-account/`, `supabase/functions/_shared/accountCleanup.js`, `src/utils/securityGuard.js`, `api/`, any migration file, moderation or filter code (`_shared/moderation*.js`, `textFilter.js`, `rateLimitAndBot.js`, `publishCore.js`), RLS or grants, `src/supabaseClient.js`, and `src/App.jsx`. Claude handles those in a follow-up step. No `supabase db push`, `supabase functions deploy`, `supabase secrets set`, Vercel deploys, or pushes to main. Do not create Cloudflare resources.

**Steps:**
1. **`_shared/objectStore.js`:** export `put(key, body, contentType)`, `remove(keys)`, `download(key)` and `publicUrl(key)`. Read `STORAGE_BACKEND` from `Deno.env`.
   - `supabase` mode: use the existing Supabase Storage calls and URLs, byte-identical to today.
   - `r2` mode: use the S3-compatible API at `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com/<R2_BUCKET_MEMES>/<key>`, signed with `aws4fetch` imported inside Deno only (`npm:aws4fetch` or esm.sh, pinned version). Do not add it to `package.json`. Set `Cache-Control: public, max-age=31536000, immutable` on every put. `publicUrl` returns `${R2_PUBLIC_BASE_URL}/${key}`. Never use an `r2.dev` URL.
   - Keep the module plain JS so Node unit tests can import it. Inject env/fetch for tests.
   - Keep object keys the same as today's Storage paths (for example `battles/...`), so copied files keep their keys. Put share cards under a `share-cards/` key prefix in the same R2 bucket.
2. **`publish-meme`, `battle-image`, `share-card`:** route their public-bucket writes and URL building through `objectStore`. Leave quarantine reads, signed URLs and all moderation logic exactly as they are.
3. **`scripts/r2-copy-storage.mjs`:** a Node script that Cormac runs locally. It uses `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` + the `R2_*` vars from the environment and never hard-codes them.
   - It lists every object in `memes` and `share-cards` and copies each one to R2 under the same key, with `share-cards/` added as a prefix for that bucket, skipping objects R2 already has (HEAD check). It must be safe to run twice.
   - `--dry-run` is the default and only lists. `--apply` writes. It prints counts and bytes.
4. **`scripts/r2-rewrite-urls.mjs`:** dry-run by default. It finds DB rows whose `image_url`, `poster_url` or `base_image_url` (memes and battles tables; check `supabase/migrations/20261115000010_33_10_own_storage_urls.sql` and `20261120144742_daily_battles_v2.sql` for the exact columns) start with the Supabase public Storage prefix, and prints the rewrite to `R2_PUBLIC_BASE_URL`. `--apply` updates in batches of 100. Do not run it with `--apply`.
5. **`tests/storageStub.js`:** `blockStorage(page)` must also stub `https://img.thememes.net/**`, so smoke tests never fetch real R2 files.
6. **`tests/unit/objectStore.unit.mjs`:** cover both modes: URLs, the Cache-Control header, the signed request going to the right host and bucket, and identical output in supabase mode. Make sure `npm run test:unit` picks it up (follow how existing `tests/unit/*.unit.mjs` are run).
7. **`.env.example`:** add, with blank values and a comment, `STORAGE_BACKEND`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_MEMES` (example `thememes-media`), `R2_PUBLIC_BASE_URL` (example `https://img.thememes.net`).
8. **`docs/R2_CUTOVER.md`:** a short runbook in plain English. Cutover order:
   1. Cloudflare bucket + custom domain + bucket-scoped API token.
   2. Edge Function secrets.
   3. Claude's follow-up (CSP, allow-lists, migration) merged and the migration applied.
   4. Deploy the functions.
   5. Copy script dry-run, then `--apply`.
   6. Set `STORAGE_BACKEND=r2`.
   7. Watch for 48 h.
   8. Optional URL rewrite.

   Add a rollback section: set `STORAGE_BACKEND=supabase`. Old Supabase files are not deleted.

**Done when:**
- [ ] `npm run lint`, `npm run build`, `npm run test:unit` and `npm run test:security` exit 0
- [ ] `npm run test:smoke` passes with no real requests to `*.supabase.co/storage` or `img.thememes.net`
- [ ] With `STORAGE_BACKEND` unset, the three functions produce the same URLs and calls as before (unit test proves it)
- [ ] `node scripts/r2-copy-storage.mjs` with no flags writes nothing
- [ ] No secrets in any committed file. `git diff --stat main` shows only the files listed above
- [ ] Not visual, so no screenshots needed
- [ ] Committed on `gemini/r2-storage-move`. Do not merge or push to main.

**Finish with the HANDOFF REPORT format from `AGENTS.md`.**

### Copy to here
---

## Claude follow-up (step 2, after Gemini returns; not in Gemini's scope)
tech-lead, careful pass:
- **CSP:** add `https://img.thememes.net` to img-src/media-src in `index.html` (:22) and `vercel.json` (:505), identically.
- **R2 switch in moderation/security code:** `moderate` approve path, `delete-account` (:75), `_shared/accountCleanup.js` (:5 accepts both origins).
- **Dual-origin allow-lists:** `src/utils/securityGuard.js` (:19), `api/meme-og.js` (:24), `api/battle-og.js` (:33).
- **Migration:** a new one adding `https://img.thememes.net/` as a second allowed prefix to the URL CHECK constraints. Apply it only on Cormac's go.
- **Tests:** update `tests/unit/mediaOriginCsp33_10.unit.mjs` and `tests/security.spec.js`.

Then legal (new processor: Cloudflare R2), then qa-reviewer.

## Report
Received 2026-11-29. Commit `be0c88a`. Gemini committed it on `migrate_storage_cloudflare_r2` in its own Antigravity worktree, and Max fast-forwarded `gemini/r2-storage-move` to it. The diff touches only the 10 allowed files (+1414/−26).
- objectStore.js: STORAGE_BACKEND switch, default supabase. Deno uses `npm:aws4fetch@1.0.20`; Node/tests sign SigV4 with Web Crypto. Cache-Control is immutable. r2.dev is rejected. `share-cards/` prefix.
- publish-meme, battle-image and share-card are routed through objectStore. Quarantine, signed URLs, held videos and moderation are untouched.
- Copy and rewrite scripts are dry-run by default. Rewrite covers memes and battles, in batches of 100.
- The storageStub now also blocks img.thememes.net. Also added: unit tests, .env.example and docs/R2_CUTOVER.md.
- Checks reported:
  - lint, build, unit (421 + 164) and security (1 skipped: staging env unset): pass.
  - smoke: 78 pass, 2 skipped, 40 failed, which Gemini says were already failing on main (T-030 age gate, auth/rate-limit/profile).
  - Both scripts exit 1 when there are no env vars and write nothing.
- Gemini linked node_modules as a junction to the main checkout. It is gitignored and not committed.
- Gemini's question: should `caption_battle_winners.image_url` be added to the rewrite script? Max: yes, and it should go in the Claude step 2 follow-up.

## Review
- tech-lead (2026-11-29): APPROVED, inert while STORAGE_BACKEND is unset.
  - lint, build and unit pass. The 40 smoke failures are the same IDs as main's and none are storage-related.
  - Must fix in step 2, before flipping to r2:
    1. Cache purge on moderate/delete-account deletes, or a shorter max-age, because removed memes would stay cached. Legal: Online Safety Act takedowns.
    2. share-cards are private on Supabase. Use a private R2 bucket or block the prefix, and accountCleanup must delete them.
    3. Lazy-init objectStore so a bad R2 config can't crash the functions at boot. A malformed R2_PUBLIC_BASE_URL breaks share-card even in supabase mode.
    4. Check the copy dry-run byte total against the 5 GB Supabase egress quota.
  - Nits: AWS SigV4 test vector; `If-None-Match: *` for upsert:false; R2_CUTOVER.md:68 wording.
  - Also in step 2: add `caption_battle_winners.image_url` to the rewrite script.
- Claude step 2: d4e876e (CSP, allow-lists, moderate/delete-account on both stores + purge, lazy init, private share-cards, migration, tests) and 55af642 (legal conditions + nits). tech-lead approved d4e876e. Open nit: purge public URLs after a held-video approve.
- legal-compliance (2026-11-29): cleared with conditions. All 5 are built in; see D-013.
- qa-reviewer (2026-11-29): SHIP at 55af642. lint, build and unit pass. Security has the same skip as main. Smoke has the same 40 failures as main. Merged to main and pushed (D-007). The switch is unset, the migration is NOT applied, and the functions are NOT deployed.

## Cutover log
- 2026-11-30: Cloudflare is set up (bucket thememes-media, img.thememes.net, CORS, R2 token, purge token, $1 budget alert). All 7 Supabase secrets are set, and STORAGE_BACKEND is still unset.
- 2026-11-30: Migration `t039_r2_media_urls` applied to live on Cormac's "go". All 4 constraints were validated.
- 2026-11-30: Storage size from `storage.objects`: memes has 15 files (13.1 MB) and share-cards has 7 (0.75 MB), so 22 files and 13.8 MB in all. That is about 0.3% of the 5 GB egress quota, so the copy is safe.
- 2026-11-30: Deployed publish-meme v21, share-card v4, moderate v7, delete-account v4 (verify_jwt off, as before) and battle-image v4 (verify_jwt on, as before) with the Supabase CLI, STORAGE_BACKEND still unset. Spot check: all ACTIVE with no boot errors. Unauthenticated calls get sign_in_required or 401 as before. share-card is GET-only, as before.
- 2026-11-30: Copy script fix: it used to build the R2 store via STORAGE_BACKEND=r2, which tripped the live-takedown purge guard. It now forces `backend: 'r2'`, because the copy only writes.
- 2026-11-30: Copy `--apply` done: 12 live files (2.35 MiB) copied, 0 errors. A rerun skips all 12, so it is safe to repeat. 3 removed/orphaned files (10.1 MiB) were deliberately not copied. https://img.thememes.net serves the files: 200, correct content-type, so the custom domain is Active.
- Found: Cloudflare rewrote the browser cache to `max-age=14400` (4 h, the zone's Browser Cache TTL) in place of our 3600. A purge can't clear browser caches, so a removed image could stay in a viewer's browser for up to 4 h. Fix: Cloudflare → thememes.net → Caching → Configuration → Browser Cache TTL = "Respect Existing Headers".
- Next: set STORAGE_BACKEND=r2 (needs CF_ZONE_ID + CF_PURGE_TOKEN, both already set), then the takedown 404 smoke test, then a 48 h watch.
- 2026-11-30: Cloudflare Browser Cache TTL set to "Respect Existing Headers". Confirmed: images now return `max-age=3600, s-maxage=86400`.
- 2026-11-30: **STORAGE_BACKEND=r2 set** (digest matches "r2"). New public uploads go to R2.
- 2026-11-30: Takedown test with a throwaway file: R2 put 200, then delete, then the public URL returns 404. The edge-cache purge is NOT yet verified: .txt is not edge-cached, and CF_ZONE_ID/CF_PURGE_TOKEN are not in .env.local. To verify, add both locally and rerun with a .webp test file.
- 48 h watch started 2026-11-30. Rollback: `supabase secrets set STORAGE_BACKEND=supabase`.

### Edge purge verified (2026-11-30)
Throwaway `_purgetest/<ts>.webp` on R2: GET1 MISS → GET2/GET3 HIT (edge cached, `s-maxage=86400`) → `remove()` returned `purged:true` → next GET **404 MISS** immediately. Takedown legal condition (D-013) proven end to end. Local-only purge token `thememes-cache-purge-local` (30-day expiry) in `.env.local`; live functions keep their own token.
