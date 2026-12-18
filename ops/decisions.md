# Decisions

Max collects decisions here. Open ones go into every report to Cormac until they're answered. Each has a recommendation.

## Open

### D-002: Monthly spending cap
Set a monthly cap for new spend in `budget.md` (currently £0).
**Recommendation:** keep £0 until there's a specific need; decide per item.

### D-003: Gemini AI images: commercial use and watermarks
Before images from the Gemini app are published on the site at scale, legal-compliance checks Google's current terms: may outputs be used commercially on a site that later carries ads, who owns them, are visible watermarks or SynthID marks present and must they stay, and is any AI-content labelling needed.
**Status:** checked 21 Nov 2026 by legal-compliance. **C1 confirmed 21 Nov 2026:** Media watermark already showed Off in Gemini Settings on Cormac's Pro account before B002 was generated; it was not changed. **C3 met.** **C4 human check:** Cormac approved all 20 final B002 images on 21 Nov 2026 after viewing the contact sheet. **C2 met for B002:** on 21 Nov 2026 Gemini's verification detected SynthID in the converted WebP of P03 (`battle-panicking-robot`). C5, C6 and C7 are met for the battle launch, live 21 Nov 2026, with library display names deferred below. Forge and house-meme image swaps need their own check (**done 23 Nov 2026: cleared with conditions; labels shipped, follow-ups in T-011**). Originals from Gemini are JPEG, so read "original PNG" in C2 as the original download. Images can be generated and curated, but **nothing is published until C1-C7 are met**. Next re-check due by 21 Feb 2027, or sooner if Google's terms change, and again before ads go live. This is a compliance check, not formal legal advice.

**Verdict**
- **New, original Gemini app images (B001 and the 20 replacement templates): CLEARED WITH CONDITIONS.**
- **Existing `public/meme-templates/` library: NOT CLEARED** for ads or wider promotion until reviewed (see Finding 6).

**Conditions for new images**
- **C1, visible mark:** before generating, Cormac opens gemini.google.com > Settings > Media Watermark and turns the visible mark off using Google's own setting. If the setting is not there, stop and tell Max. Do not crop, paint out, cover or use a remover tool on the mark.
- **C2, processing:** images made with the mark off may be resized, cropped, converted to WebP and captioned. Never deliberately remove or attack SynthID. Keep the original PNG, and test one converted image with Gemini's verification tool per batch, recording the result.
- **C3, prompts:** take "no watermarks" out of the B001 style block and future batches, so no prompt asks the model to suppress a mark.
- **C4, content:** no real people, characters, brands or close recreations of a famous meme photo or drawing. Reuse the joke idea only, with a different subject, setting and composition. A person checks every image.
- **C5, honest wording:** do not say or imply the art is human-made. Replace "We redrew each format" and "safe to share anywhere" (`src/data/memeTemplates.js:1104-1108`) and "Original artwork by THE MEMES.net" (`src/utils/templateSeo.js:51`). Add a plain "AI-generated image" note where these images appear, and a line on the legal pages.
- **C6, names:** change the priority display names in Finding 5 before the new images go live.
- **C7, records:** one `assets/image-log.md` row per image, including the date, Gemini account plan, watermark setting and this check.

**Findings**
1. **Commercial use: permitted by inference, not expressly granted.** Google's Terms and Prohibited Use Policy apply to Gemini Apps. I found no ban on commercial use of consumer Gemini app images and no express commercial licence. I found no difference in usage rights between free and paid consumer plans. The API has its own terms and is not covered by this clearance. Google Labs tools (Flow, ImageFX) are also outside it. Google's Terms carry an indemnity from business users, so Cormac could bear the cost of claims arising from unlawful use.
2. **Ownership: Google will not claim ownership, but that does not guarantee Cormac owns copyright.** UK protection for wholly computer-generated works still appears in the Act, but the Government proposed removing it in March 2026; I found no repeal. Assume others may be able to reuse these images and that similar images may exist. We remain responsible for infringement, privacy, deception and other prohibited uses.
3. **Watermarks.** All Gemini app media carries invisible SynthID, and Content Credentials are also used. The setting changes only the visible mark. Google limits that setting to AI Ultra in India, South Korea and Vietnam and withholds it from work or school accounts. The page does not name the UK or state a UK plan requirement, so C1 must be checked on Cormac's account. Google's Terms say not to "remove, obscure or alter" its branding, logos or legal notices, so cropping or covering a visible Gemini logo is treated as not allowed. Our bottom caption and 9:8 crop could do this by accident. The terms are silent on WebP conversion, resizing and loss of metadata; C2 is the cautious reading.
4. **Labelling.** UK: I found no general legal duty to label AI images. The ASA has no blanket rule, but disclosure is needed where leaving it out would mislead, and the Government supports labelling best practice. EU: Article 50 has applied since 2 Aug 2026 and can reach non-EU deployers whose output is used in the EU. The deployer label duty targets deepfakes, with a lighter duty for evidently satirical or creative work. Clearly fantastical neon scenes should fall outside it, but photorealistic people or events might not. Once ad-funded, the site should assume it acts professionally. A simple label is advisable everywhere.
5. **Template names.** Keeping `tpl-*` filenames for now is acceptable at low risk, but they are not truly internal: they appear in public `/seed/` URLs. Rename them before ads, starting with `tpl-spiderman-point`, `tpl-gigachad-verdict`, `tpl-woman-yelling-cat` and `tpl-drake-compare`. Do not use old names in alt text or metadata.
   - **Change first:** "GigaChad Verdict" / "GigaChad refuses to elaborate" to "Unbothered Verdict"; "This Is Fine" to "Calm in the Chaos" (its creator publicly objected to an unlicensed AI-company ad in 2026); "Stonks" / "Not Stonks" to "Line Goes Up" / "Line Goes Down"; "Always Has Been" to "It Was Always This Way"; "Change My Mind" to "Hot Take Booth"; "Buff vs Smol doge" to "Buff vs Smol".
   - **Also change:** caption slots that force "STONKS", "NOT STONKS", "CHANGE MY MIND" and "always has been" (`supabase/functions/_shared/houseTemplates.js:18-25`); "Spiderman Pointing" (`src/data/seoRouteCopy.js:171`); "Drake-style" and the Drake aliases (`src/data/memeTemplates.js:59-60`).
   - **Before ads, review:** "Sad Keanu Sprinter" (real person), "Pepe Pony", "Harambe Hooves", "Nyan Neigh", "Rickroll Runner" and the `$DOGE` / `$PEPE` tickers.
   - **Technical note:** battle names are stored in the `battle_settings` row, and the original migration uses `on conflict do nothing`. Editing that old migration will not update an existing database; a new migration is needed.
6. **Existing library risk.** `src/data/memeTemplates.js` says these 52 templates were made with Gemini, and they are wired into template pages and the sitemap. I viewed 6 and did not check the live site. `hero-slaps-sidekick` closely evokes Batman and Robin; `disaster-girl` recreates a famous photo of a real child; `woman-yelling-at-cat` recreates a real TV scene; `drake-reject-approve` copies the pose and outfit of a real performer's meme. None of the 6 shows a visible Gemini mark, and there is no record of whether the setting or an edit caused that. `assets/image-log.md` has no entries for them.

**Cormac to decide**
1. **Gemini plan:** buy nothing yet. Check whether Media Watermark appears on the current account. If it does, the cost is £0. If not, bring it back for a decision.
2. **Existing library:** recommended, hide the 4 flagged templates from public pages and review the other 48 before ads. Nothing is deleted. **Cormac approved hiding the 4 on 21 Nov 2026** (live since 21 Nov 2026, commit 3dfcaa3). He also asked for their raw source copies in the ignored `images/` folder to be discarded; those 4 went to the Recycle Bin. The other 48 still need review.
   **Library display names deferred:** on 21 Nov 2026 Cormac approved keeping names in `src/data/memeTemplates.js` (such as "Change My Mind" and "Stonks") for the 22 Nov battle launch. They must be renamed before ads go live.
3. **Before ads:** recommended, ask a UK solicitor: "Can a UK operator use images generated in the consumer Gemini app on an ad-funded website under Google's current Terms, what does the business-user indemnity expose them to, and do recognisable meme-format recreations create copyright, passing-off or image-rights risk?"

**Limits of this check:** Google pages were checked through search excerpts, not a full read of each page. Before relying on C1, confirm the wording on the watermark page in a browser.

**Sources (all checked 21 Nov 2026)**
- Google Terms: https://policies.google.com/terms?hl=en-GB
- Service-specific terms: https://policies.google.com/terms/service-specific?hl=en-US
- Generative AI Additional Terms (retired for most users): https://policies.google.com/terms/generative-ai
- Prohibited Use Policy: https://policies.google.com/terms/generative-ai/use-policy
- Gemini Apps Privacy Hub: https://support.google.com/gemini/answer/13594961?hl=en-GB
- Gemini watermark settings: https://support.google.com/gemini/answer/17405358?hl=en
- Gemini verification, SynthID and Content Credentials: https://support.google.com/gemini/answer/16722517?hl=en-gb
- Gemini API terms: https://ai.google.dev/gemini-api/terms
- AI Act Article 50: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50
- AI Act Article 2: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-2
- Commission Article 50 FAQ: https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act
- Commission Article 50 guidelines, C(2026) 5054: https://ai-act-service-desk.ec.europa.eu/sites/default/files/2026-07/guidelines_on_the_implementation_of_the_transparency_obligations_for_certain_ai_systems_under_article_50_of_the_ai_act_bzptwqhk0ikg1dtlddap41psfy_131215.pdf
- UK Government report on copyright and AI: https://www.gov.uk/government/publications/report-and-impact-assessment-on-copyright-and-artificial-intelligence/report-on-copyright-and-artificial-intelligence
- IPO guidance on copyright exceptions: https://assets.publishing.service.gov.uk/media/5a7f4cf640f0b62305b864e6/Exceptions_to_copyright_-_Guidance_for_creators_and_copyright_owners.pdf
- ASA on AI disclosure: https://www.asa.org.uk/news/disclosure-of-ai-in-advertising-striking-the-balance-between-creativity-and-responsibility.html
- AdSense Publisher Policies: https://support.google.com/adsense/answer/10502938?hl=en
- "This Is Fine" dispute: https://techcrunch.com/2026/05/03/this-is-fine-creator-says-ai-startup-stole-his-art

### D-004: Gemini worktree
Set up `../thememes-net-gemini` as a git worktree for Antigravity (recommended), or use strict turn-taking in one folder.
**Recommendation:** worktree. One command, `git worktree add ../thememes-net-gemini -b gemini/<task-slug> main`, then open that folder in Antigravity.

### D-005: Recognisable meme template names
Some existing template files reference real people or characters by name (for example `tpl-spiderman-point`, `tpl-gigachad-verdict`, `tpl-woman-yelling-cat`). legal-compliance to review whether the names, the images, or both should change as part of the image replacement.
**Recommendation:** replace with original AI images and neutral names during the feed image work.

### D-006: Gemini takes the heavy code work (Cormac, 23 Nov 2026)
Cormac's Pro plan includes Antigravity, so Gemini can do the bulk of code building and save Claude usage. **Proposed standing brief** (Max recommends):
- **Gemini builds:** features and fixes that have a written spec (a concept card or a handoff), bulk edits and renames, tests, and screenshots. Neon (medium/high thinking) handles builds; Hydrogen (low) handles bulk edits.
- **Claude keeps:** deciding what to build, writing each handoff, design/legal/audio calls, and review, QA and merging. Also anything touching security, RLS, migrations, money/M$, moderation, `vercel.json`/CSP, and deploys.
- **How:** one handoff per task from `/handoff`, saved in `ops/handoffs/`. Gemini works on a `gemini/<slug>` branch in its own folder (D-004) and returns the report from `AGENTS.md`. Claude reviews, then Cormac says when to ship.
- **First task:** `ops/handoffs/H-20261123-01-slots-surge.md`.
**Recommendation:** approve, together with D-004 (worktree). Cost: £0, because it's included in the Pro plan. Risk: Gemini output still needs a Claude review pass, about a third of the cost of Claude building it.

## Decided

### D-008: Hide 4 more library templates that copy famous photos (Cormac, 28 Nov 2026)
Cormac, via the decision prompt on 28 Nov 2026: "Hide now, redo later".
- **Why:** during the T-027 review, legal found that 4 `public/meme-templates/` pictures closely recreate famous photos or a copyrighted character: Distracted Boyfriend, Change My Mind, Gigachad and Is This a Pigeon. In the UK, recreating a photo's composition can still infringe copyright (Temple Island v New English Teas). This breaks D-003 condition C4.
- **What:** the 4 templates are set `hidden: true` in `src/data/memeTemplates.js`, the same way as T-004. Their pages and `-meme-generator` aliases 302 to `/templates`, and they are out of the sitemap and the hub. **The image files are kept, not deleted.**
- **Next:** image-studio makes original replacements (the B002 magpie picture already exists for Distracted Boyfriend). Legal reviews all 48 library images (D-003 Finding 6), and the template-subreddit post stays on hold until that review is done.
- **Revert:** remove the 4 `hidden: true` lines and the 4 redirects in `vercel.json`.

### D-007: Max deploys without asking each time (Cormac, 26 Nov 2026)
Cormac, in chat on 26 Nov 2026: "Skip deploy question - always deploy - until we have 1000s of users."
- **What changes:** Max pushes reviewed work to `main` (Vercel production deploy) without asking first, and says so in the report.
- **What doesn't change:** every deploy still needs green lint/build/unit tests, a `qa-reviewer` ship verdict and the usual sign-offs (§3.6). Production database migrations, Edge Function deploys that touch moderation/security, spending, and deleting user data or files still need Cormac's OK each time. Gemini work still gets a Claude review before merging.
- **Ends:** when the site reaches thousands of users (analytics-lead flags when weekly users pass 1,000), or whenever Cormac says so.

### D-001: The stack is Vite + React, not Next.js (21 Nov 2026)
The team brief said "Next.js/Vercel/Supabase". The code is a Vite 8 + React 19 single-page app with Vercel serverless functions in `api/` and Supabase. The agent files describe the real stack. Moving to Next.js would be a big migration and is **not** planned; it would need its own pitch and Cormac's OK.

## D-009: Hide 15 more template pictures; watermark and AI-label style (Cormac, 28 Nov 2026)
- **Hide now, redo later.** Hide the 15 templates that T-029 legal marked BLOCKED: this-is-fine, hide-the-pain, once-again-asking, it-was-aliens, workshop-argument, sleeping-then-awake, kombucha-girl, success-kid, bad-luck-brian, cheers-toast, for-the-better-right, fancy-hamster, am-i-out-of-touch, evil-inner-voice, buff-doge-vs-cheems.
  - Each gets `hidden: true` plus a 302 redirect to /templates. Nothing is deleted.
  - They get redone as originals in Gemini later, alongside the 12 Days of Christmas images.
  - 29 templates stay live.
  - Gigachad is dropped and won't be redone.
- **Gemini mark:** the template pictures never had a visible Gemini mark. It was turned off as a Gemini option when they were made, not cropped or painted out, so they are logged as clean (T-029 L1).
- **Watermark and AI label style:** the THE MEMES.net watermark stays subtle. Where a "made with AI" label is required, it should be subtle too, visible only if you look hard, while still meeting any legal minimum (legal to confirm).
- **Also in this change:** public aliases that name real people, characters or brands are removed (T-029 L2). Grumpy Kitty is renamed Unimpressed Cat and Yes Chad is renamed Calm Yes. Slugs are unchanged.

## D-010: Online safety, play it safe (Cormac, 28 Nov 2026)
Cormac: "let's do 1, 2, 3 and 5 ... play it safe and go with all legal's recommendations. I'd rather not consult a lawyer ... future proof against that new law."
- **D1(a)** An account is required to upload images and video. Anonymous users can still browse, vote and comment. **D1(b)** Tech-lead finds a free known-CSAM hash-matching option. Anything paid comes back to Cormac.
- **D2** Self-declared age at sign-up and first upload. **Minimum age 16** to have an account or post (not 13), to stay ahead of the planned UK under-16 social media ban. Browsing stays open to everyone. Highly effective age assurance (paid) is not used now. If the 2027 regulations require it, it comes back to Cormac.
- **D3** Vegas Room behind an 18+ self-declaration. No new escalation features (35.7d, 35.8) for under-18s.
- **D4** No lawyer. Q1–Q5 are answered by taking the safer option each time.
- **D5** Cormac is the accountable person and signs the 3 OSA records.
- **Gate OK:** this covers the migrations and moderation Edge Function changes needed for G1–G18. They still go through tech-lead sign-off and QA before production. Paid items (G9, any paid hash matching) still need a separate OK.

## D-011: Safety follow-ups, Cloudflare and spending (Cormac, 28 Nov 2026)
Cormac, in chat on 28 Nov 2026, answering the five T-030 questions.
- **1. Redeploy `publish-meme`, `moderate`, `profile`: yes.** Max deployed all three on 28 Nov 2026 from main `55cfbbd`. Checked live: an upload with no account gets `401 sign_in_required`.
- **2. Moderator alert webhook: yes.** Cormac creates the Discord webhook. It is saved in Supabase Vault as `moderation_digest_webhook_url`.
- **3. NCA CSEA-IRP registration:** Cormac registers. He needs an @thememes.net email address first (see below).
- **4. Microsoft PhotoDNA: yes.** Cormac applies at https://myphotodna.microsoftmoderator.com/Profile with an @thememes.net email address. Hash matching goes into `publish-meme` once he is approved.
- **4b. Move image hosting to Cloudflare: yes, keen.** This fixes the Supabase egress problem, and Cloudflare's free CSAM scanning tool then works too. Step 1: move thememes.net DNS from GoDaddy to Cloudflare (free). That also gives free email forwarding for @thememes.net. Step 2: tech-lead plans the R2 move.
- **5. Hate-symbol detection (Sightengine): hold.** Nothing paid until the site has lots of users. This also covers Supabase Pro, Vercel Pro and paid moderation.
- **ICO data protection fee (29 Nov 2026):** Cormac runs the ICO self-assessment. He pays (about £47/yr by direct debit) when the first real user signs up. The weekly review watches real sign-ups (baseline: 3 owner test accounts) and flags it.

## D-012: GIF page back, template 302s stay, layout wave now (Max, on Cormac's "do what you think is best", 29 Nov 2026)
- **`/gif-meme-maker` is its own page again** (was a 301 to `/meme-generator`). It opens the editor in GIF mode, has its own title, description, intro copy and OG card. 5 of the top 16 GSC queries are GIF variants. Free.
- **The retired-template redirects stay 302** until T-029 decides whether those pages come back. Cost: a few "Page with redirect" rows in GSC.
- **T-037 layout bug wave starts now**, shipped with the GIF page under D-007 after QA and sign-offs.

## D-013: R2 image hosting, legal conditions (Max, from D-011 4b + legal sign-off, 29 Nov 2026)
- **Cloudflare R2 serves public meme/battle images at `img.thememes.net`** behind `STORAGE_BACKEND` (T-039). Supabase keeps the database, auth, quarantine and the private share-card cache. Cloudflare's role in the privacy policy grows; it is not a new party. Its self-serve DPA (SCCs + UK Addendum / UK-US data bridge) covers it.
- **Legal conditions, all built into T-039:**
  1. The privacy policy names Cloudflare for "storing and delivering public meme images".
  2. The Cloudflare cache-purge token is required before the switch; the code refuses R2 uploads without it.
  3. Purge failures are logged and shown to the moderator.
  4. Step 6 of the runbook includes a takedown smoke test (404 within a minute).
  5. The copy script copies only files a live row still uses.
- **Cost:** £0 at current size. R2 needs a card on file. Cormac sets a billing alert.

## D-014: No PhotoDNA, use Cloudflare's CSAM Scanning Tool (Cormac, 30 Nov 2026)
- **Replaces D-011 item 4.** Cormac does not proceed with Microsoft PhotoDNA: too much personal liability for an unincorporated operator.
- **Cloudflare's free CSAM Scanning Tool instead** (Caching > Configuration). Cormac switched it on; seen on in his dashboard 30 November 2026 (email verification not yet confirmed).
- **Known limits:** it scans content served through the Cloudflare cache, so it is not a check before publishing. Format and R2 coverage are not stated in Cloudflare's docs. Enabling it authorises Cloudflare to report matches to NCMEC. That does not replace our NCA report. Late removal can cost us all Cloudflare services.
- Cloudflare's general account terms also contain a broad customer indemnity with no stated cap. It already applies to our account; the tool's own terms add no separate indemnity.
- Pre-publish hash matching stays an open gap (G2).

- **Conditions (legal, 30 Nov 2026):** privacy and terms wording and the revised CSAM procedure were to go live before the tool was switched on. Cormac switched it on first; both published 30 November 2026. Still to do: block test, inbox cover, balancing note. Matches arrive by daily email; our clock starts when the email arrives. Cloudflare's NCMEC report is not treated as ours (OSA s.70(5)).

## D-015: Keep reported CSEA material as SI 2026/268 reg. 8 requires (Cormac, 30 Nov 2026)
- **Keep for 1 year from the NCA report**, and the report reference for 5 years. Replaces "delete the file, keep hashes only". Cormac first asked for 30 days, then agreed to a year once the regulation's period was pointed out.
- **Fix approved:** moderation and publishing code, procedure, public wording (T-042). Deploying the functions still needs sign-offs and QA first.
- **Uploads stay open** meanwhile (Cormac declined a pause). **No lawyer** (Cormac declined advice).
- **Timing (Cormac, 30 November 2026):** Cormac first chose to wait for NCA approval, then chose to keep the Cloudflare tool on because traffic is very low. Legal's remaining conditions are being finished while it is on. He will not email the NCA again.
- **Open:** the NCA was to confirm how to hold the material safely before long-term storage goes live. With no email going out, this comes back to Cormac with legal's view when T-042 is ready to deploy.
- **Follow-ups approved (Cormac, 30 Nov 2026), T-043:** legal's C1-C6 after T-042 deploys. Due dates count from that deploy.

## D-016: Cut Vercel deployment storage (Cormac, 3 Dec 2026)
- Vercel warned that 75% of the 10 GB Hobby deployment storage was used. 53 of the last 100 deployments were previews of `claude/*` branches.
- **Approved:** (1) Cormac deletes old preview deployments in the dashboard; (2) Cormac sets a Deployment Retention Policy (short for previews, about 1 month for production); (3) `vercel.json` `git.deploymentEnabled` turns off deployments for `claude/**` and `gemini/**`. Agent branches get no Vercel preview; QA uses local `npm run build && npm run preview`.
- **Revert (3):** remove the `git` block from `vercel.json`.

## D-017: Max keeps typing prompts into Gemini, Route B (Cormac, 5 Dec 2026)
- **Risk raised:** legal-compliance said Google's Terms restrict automated access to its services. Max typing prompts into Gemini in the browser pane, in Cormac's signed-in account, counts as automated access. On 5 Dec Google's robot check (`google.com/sorry`) blocked downloads from the pane, then Gemini refused new images there. B004, B005 and 11 of the 16 B006 images were made this way.
- **Decision:** Cormac chose to keep Route B, so he accepts the risk to his Google account. Max does not get past robot checks or CAPTCHAs. If one appears, Cormac saves the images or pastes the prompts himself in his own Chrome (Route A), as he did for 5 B006 re-rolls.
- **To revisit:** if Google flags the account again or restricts it, or if legal's annual D-003 recheck (Feb 2027) finds the terms have tightened.

## D-018: No per-batch SynthID test (Cormac, 5 Dec 2026)
- **Change to D-003 C2:** Cormac decided we don't need to test one image per batch with Gemini's verification tool. Gemini puts SynthID in everything it makes. The 21 Nov test showed it survives our crop, WebP conversion and captions.
- **Still in force:** never deliberately remove or attack SynthID, and keep the original downloads.
- **Retest once** if the processing pipeline changes (new encoder, heavy filters or AI upscaling), or at the D-003 recheck (21 Feb 2027).
- **C1, visible mark (5 Dec):** Max viewed the 8 re-roll originals and image-studio curated the first 8 at full size. None of the 16 has a visible Gemini mark, so the watermark setting is still Off in practice.

## D-019: Build Meme Crossing, Meme Defense and Ghost Lap (Cormac, 7 Dec 2026)
- **Go:** Cormac said "yes, please do it all" to the 7 Dec recommendation: build Meme Crossing, Ghost Lap and Meme Defense (T-055). No spending; art drawn in code.
- **Conditions carried from the concept cards:** original mascot (no Pepe); never use "Frogger", "Crossy Road" or "Missile Command" in copy, meta or code; no military/bombing wording; SEO targets generic terms only.
- **Leaderboards:** global boards need migration `20261207120000_t055_new_arcade_leaderboards.sql` (not applied; needs Cormac's OK). Until then each game keeps a local best.

## D-020: Global leaderboards for Meme Crossing, Meme Defense and Ghost Lap (Cormac, 7 Dec 2026)
Cormac: "yes, turn on global leaderboards of course!" Production migration `20261207120000_t055_new_arcade_leaderboards.sql` applied 7 Dec (adds crossing/defense/ghostlap to `scores_game_check` and `arcade_game_limits`). Client limits and board list updated to match; leaderboard buttons and copy restored. QA ship. Score caps are estimates: revisit after real play.

## D-021: Six winter wish-list calls (Cormac, 16 Dec 2026)
Cormac said yes to all six recommendations from the 15 Dec notes ("1 yes", then "2 yes … 6 yes!"):
1. **Air-walk GIF in the feed:** posted once as a MemeBot house meme on 27 Dec (start of New Year week; scheduled task trig_017cFm1ANiaQkyf1LtML4gJ7). Image is `/seed/meme-airwalk-2026.gif`, drawn in code, so no AI label.
2. **Craps:** MemeDollarz play-money only, payouts through `validateStakedGamePayout`, and legal-compliance signs off before it goes live.
3. **Time capsule:** client-only. The photo stays on the player's device and is never uploaded.
4. **No drinking games:** under-18s use the site, so build an alcohol-free student party pack instead.
5. **AI Christmas card:** reuses the existing `ai-caption` function unchanged, signed-in players only. No new AI cost.
6. **MemeMotorZ:** drop the "Trumpz" name and use made-up cars only (no real makes, models or logos).

## D-022
**17 Dec 2026 · Cormac: "yes please" to the House Judge plan (T-051), including the database migration.**
- Each Daily Caption Battle gets one labelled "House Judge's pick", drawn at random from people's captions 3 hours before close. It is never a vote: scores stay people-only.
- The pick only breaks ties on votes (including 0-0), ahead of earliest entry. House captions still can never win.
- The battle card shows an honest activity line ("N captions (H house) · V votes") and "No votes yet. Yours could decide it." when there are no votes.
- Migration `20261217230000_t051_house_judge.sql` is approved for production once tech-lead and legal sign off.

## D-023
**18 Dec 2026 · Cormac: "Keep staff eligible" for Daily Caption Battle prizes.**
- Legal (T-051) advised that under CAP Code s.8 staff shouldn't win their own contest's prizes. Cormac chose to keep staff, including his own account macmeme1000 (21 wins), eligible. Prizes are badges and play-money only (no cash value).
- To keep it fair and open, /rules says plainly that staff and the owner's account can enter and win under the same rules. Past wins are unchanged.
- Revisit before any real-value prize, sponsor or money feature (legal advice needed then anyway).
