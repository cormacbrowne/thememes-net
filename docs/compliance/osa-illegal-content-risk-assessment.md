# Online Safety Act: Illegal Content Risk Assessment

| | |
|---|---|
| **Service** | thememes.net (user-to-user service, UK operator) |
| **Record made** | 28 November 2026 |
| **Made by** | legal-compliance (AI agent), from the code on branch `claude/relaxed-darwin-0xfjgh` |
| **Accountable person** | Cormac Browne, owner. Signed off 28 Nov 2026 (section 8). |
| **Next review** | When the UK under-16 social media ban regulations are published, or by **1 June 2027**, whichever is first. Sooner before any significant change (see `docs/compliance/README.md`) |
| **Status** | Version 1.1 (28 Nov 2026, D-010). **Late** (see section 1). Not legal advice. |

**D-010 update (28 Nov 2026).** Cormac chose no lawyer and the safer option for every open question (Q1–Q5, see `README.md` "Decisions taken"). Being built under T-030: an account is needed to upload images and video (D1a); free known-CSAM hash matching to be found (D1b); minimum age **16** for accounts and posting, self-declared at sign-up and first upload (D2); Vegas Room 18+ self-declared (D3); new report reasons (Bullying, Self-harm or suicide, Terrorism, Scam, This is me / someone I know); an appeal route; an instant moderator alert. The CSAM procedure is in `csam-procedure.md`. **The NCA reporting duty (s.66, SI 2026/268) has applied to us since 7 April 2026.** Ratings in section 5 stay as they are until these controls pass QA and are live; they are then expected to fall (CSAM Medium to Low once uploads need an account and hash matching runs; harassment stays Medium).

## 1. Why this exists, and why it is late

thememes.net lets users post content other users see (memes, comments, captions, usernames and bios), so it is a **user-to-user service** under the Online Safety Act 2023 and must keep a written, suitable and sufficient illegal content risk assessment.

- Ofcom's deadline for services already running was **16 March 2025**. New services must have one in place when they start, and must review it before any significant change. thememes.net had public comments before 16 Nov 2026 and switched public meme uploads on that day (`instructions.md`, Phase 33 "Review result"). Video uploads, battle entries, creator profiles and multiplayer rooms came later. **No assessment was written for any of them.** No earlier assessment exists anywhere in the repo (searched `docs/`, `ops/`, `instructions.md`, `.claude/`).
- Ofcom changed its Risk Profiles on **25 June 2026**. Suicide and serious self-harm are now one harm, and cyberflashing is a new priority harm. That change counted as significant, so every provider had to update its assessment. This record uses the updated list.
- **What we are doing now:** this record (28 Nov 2026), plus the children's access and children's risk assessments in the same folder. The gap fixes in section 6 will go through Max as separate tasks. Tech-lead should confirm from git history the date users could first post, so the record shows how late it is (G16).

## 2. Method

This follows Ofcom's four steps: (1) understand the kinds of illegal content, (2) assess the risk of each, (3) decide on and put in place measures, (4) report, review and update. Risk levels use Ofcom's scale: **Negligible / Low / Medium / High**. Each rating considers likelihood and impact *with today's controls*. Every control below was checked in the code. If a control is not in the code, this record does not count it.

Evidence available: the code, the migrations, and the owner notes in `instructions.md`. We have **no** data on how much illegal content has been reported or removed so far. The `reports`, `moderation_actions`, `upload_rejections` and `moderation_incidents` tables hold it, but this record was made without database access. Community-manager should add the counts at the next review (G15).

## 3. How the service works (risk factors from Ofcom's Risk Profiles)

| Feature | What the code does | File |
|---|---|---|
| **Meme uploads** (still, GIF, video) | Only through the `publish-meme` Edge Function. The browser cannot write to `memes` or to Storage. Images are re-encoded (EXIF/GPS stripped), SHA-256 and perceptual-hashed, checked against our own banned-hash list, then image- and text-moderated. **Videos are always held `pending`** for a human. | `supabase/functions/publish-meme/index.ts`, `supabase/migrations/20261115000002_33_2_server_publish_pipeline.sql` |
| **Anonymous posting** | **Anyone can post without registering.** The browser creates an anonymous Supabase session (`signInAnonymously`) and that is enough to upload, comment, enter battles and report. Only a custom username needs a real account. | `src/utils/serverWrites.js:43`, `supabase/functions/profile/index.ts:60` |
| **Comments** | Text only, 280 chars, approved memes only. Must be cleanly approved: "review" results are refused, not held. | `supabase/functions/post-comment/index.ts` |
| **Daily Caption Battle** | Text captions on a fixed image, moderated, one entry per user per battle. | `supabase/functions/submit-caption-entry/index.ts` |
| **Usernames and bios** | Accounts only, 3–20 char handle, 160 char bio, reserved names blocked, text-moderated. Avatars come from a fixed list of 12 built-in images. | `supabase/functions/profile/index.ts`, `supabase/migrations/20261115000016_33_17_creator_profiles_and_follows.sql` |
| **Follows / notifications** | Follow a creator. Follow lists are visible only to their owner. Notifications cover votes, reactions and comments. | same migration; `20261115000008_33_8_tamper_resistant_engagement.sql` |
| **Direct messages / chat** | **None.** No DM, private message or chat feature anywhere in `src/` or the migrations. | |
| **Multiplayer rooms** | Supabase Realtime broadcast rooms reached by a 5-character invite code (no public room list). The only user text is a 2–16 char nickname, which is **not moderated**. Emoji avatars come from a fixed list. No chat. | `src/utils/multiplayer/roomCore.js` |
| **Shared Dyno Duel cars** (added 16 Dec 2026, T-072) | A player can share a car they built as a link (`?car=`): name (28 chars), plate (8), shape and stats only. Nothing is stored on our servers; the person opening it chooses whether to add it. Name and plate pass the House Rules filter plus a stricter list (mild swears, real car brands and models, real-looking plates), checked on share and again on open. A "Report this car" link emails us the link. **Low risk:** short filtered text, no images, no contact between players. | `src/utils/dynoDuelEngine.js`, `src/components/DynoDuelGame.jsx` |
| **Arcade leaderboards** | 3-character initials, pattern-checked and blocklisted in the database. | `supabase/migrations/20261115000013_33_14_arcade_leaderboards.sql` |
| **Links** | Links in any user text are blocked, except thememes.net. | `supabase/functions/_shared/textModerationConfig.js` (`blockLinks`) |
| **AI content** | AI caption writer (text only, prompt and output both moderated). One labelled house account (badge) posts AI memes, with news topics on death, crime, war, politics, religion, health, minors and sex filtered out and every line moderated. | `supabase/functions/ai-caption/index.ts`, `supabase/functions/house-agent/index.ts`, `supabase/functions/_shared/houseAgentCore.js:69-79` |
| **Money** | No payments. Play-money (MemeDollarz) cannot be bought or cashed out. | `src/utils/tokenEconomy.js`, `src/config/featureFlags.js` |

**Risk factors present (from Ofcom's U2U Risk Profile):** user-generated image, GIF and video upload; anonymous posting without registration; comments on content; user profiles; following; content shared outward by link; a service likely to be used by children (see the children's access assessment). **Risk factors absent:** direct messaging, group chat, livestreaming, user-to-user payments, marketplace, public user search for strangers, E2E encryption, hyperlink posting.

## 4. Controls we rely on (all verified)

1. **Server-only publishing.** RLS blocks direct inserts into `memes`, `comments` and `reports`, and blocks writes to Storage (`20261115000002`, `20261115000004`, `20261115000024_33_51_privilege_hardening.sql`).
2. **Automated checks that fail closed.** OpenAI `omni-moderation-latest` on images (sexual, violence/graphic, self-harm, violence) and on all text. Text also goes through a local blocklist for links, personal information and impersonation. If there is no key, a timeout or an error, the result is "review", never "approve" (`supabase/functions/_shared/moderation.js`, `moderationConfig.js`, `textModerationConfig.js`). Moderators can add extra blocked terms (`moderation_settings.extra_blocked_terms`, `20261120160014_moderation_gaps_2_6.sql`).
3. **Banned-hash list.** Removed images are hashed (exact and perceptual), so re-uploads are refused (`is_banned_image`, `20261115000003_33_3_image_moderation.sql`).
4. **Reporting.** A report button is on memes, comments, battle entries and profiles. Reasons: sexual, violence, hate, **child**, spam, copyright, other. Reporters get one report per item, and reports are rate-limited. **3 distinct reporters, or 1 "child" report, hides the item at once** and puts it in the queue (`src/components/ReportSheet.jsx`, `src/utils/reports.js`, `report_item` / `report_content` in `20261120160014_moderation_gaps_2_6.sql`).
5. **Moderator queue** at `/admin/moderation`, ordered by severity, with "child" first. Moderator role is checked twice (`supabase/functions/moderate/index.ts`, `mod_queue`, `mod_apply_decision_v2`). Removal takes the file out of the public bucket. Files from a "child" report are deleted, never copied. Every action is logged in `moderation_actions`.
6. **Strikes and suspension.** Removal adds a strike. "Remove + suspend" blocks posting for 7 days. Suspended accounts cannot post, comment, report or edit their profile (`isProfileSuspended` in every write function).
7. **Child-safety incidents** are logged in `moderation_incidents` (auto-detected or reported). The open count appears in the daily 08:00 digest (`moderation_digest_send`, `20261115000005`).
8. **Takedown form** at `/takedown` for copyright, "photo of me", privacy and "other". Requests go to moderators at priority 95 (`submit_takedown_request`, `20261115000011_33_11_legal_takedowns.sql`).
9. **Rate limits** on uploads, comments and reports (`check_and_record_rate_limit`, `20261115000007_33_7_rate_limits_and_bot_protection.sql`). Turnstile bot check runs only once its keys are set (see G8).
10. **Emergency off-switch** for uploads: `PUBLIC_UPLOADS_ENABLED` in `src/config/featureFlags.js`.
11. **Account deletion** removes the user's memes, comments and files (`supabase/functions/delete-account/index.ts`).

## 5. Risk ratings by kind of priority illegal content

| # | Kind of illegal harm | Risk | Why (risk factors vs controls) | Gaps |
|---|---|---|---|---|
| 1 | **CSEA: image-based CSAM** | **Medium** | Image, GIF and video upload with **no registration** is a strong risk factor. The service is used by teenagers. Controls: strict sexual-image thresholds (review at 0.3), videos always held for a human, a 1-report auto-hide for "child", files deleted. **But** OpenAI's image check does not score "sexual/minors", so the `sexual_minors` zero-tolerance rule never fires on images (`moderation.js` ADAPTERS.openai.supports). There is **no hash matching against known CSAM** (IWF / PhotoDNA style). Only our own banned list exists. | G1, G2 |
| 2 | **CSEA: grooming** | **Low** | No DMs, chat, livestream or stranger discovery. Follow lists are private. Contact is only possible through public comments (moderated, links and personal info blocked) and unmoderated multiplayer nicknames inside invite-only rooms. | G12 |
| 3 | **CSEA: CSAM URLs** | **Low** | All links are blocked in user text. | none |
| 4 | **Terrorism** | **Low** | Memes can carry extremist symbols. Text is checked for hate and violent threats. The image check does **not** cover hate or extremist symbols. Low volume today. | G9 |
| 5 | **Hate** | **Medium** | Memes are a common way hate spreads. Text "hate" is strict. Images: no hate-symbol detection (G9). The "hate" report reason exists. | G9 |
| 6 | **Harassment, stalking, threats and abuse** | **Medium** | Comments, captions, profiles and photo memes of real people. The harassment threshold is deliberately loose (review 0.85, reject 0.98) so that roasts pass. Doxxing (phone numbers, addresses, emails) is blocked. There is no user block or mute, and no "bullying" report reason. | G3, G4, G14 |
| 7 | **Controlling or coercive behaviour** | **Negligible** | No private contact features. | none |
| 8 | **Intimate image abuse** | **Low** | Photo uploads are possible. The sexual-image filter is strict. The "photo of me" takedown exists but is only on `/takedown`, not in the report sheet. | G4 |
| 9 | **Extreme pornography** | **Low** | Strict sexual-image thresholds. Videos are held for review. | G2 |
| 10 | **Sexual exploitation of adults** | **Negligible** | No links, no DMs, no ads. | none |
| 11 | **Human trafficking** | **Negligible** | Same. | none |
| 12 | **Unlawful immigration** | **Negligible** | Same. | none |
| 13 | **Fraud and financial offences** | **Low** | No payments or links. The house agent blocks "scam/fraud" topics. The meme stock game uses play money only. Risk: scam text pointing off-site without a link. | none (watch) |
| 14 | **Proceeds of crime** | **Negligible** | No money flows. | none |
| 15 | **Drugs and psychoactive substances** | **Low** | No links or DMs. The text check covers `illicit/violent` but **not** OpenAI's general `illicit` category. The image check does not cover drugs. | G18 |
| 16 | **Firearms, knives and other weapons** | **Low** | Same pattern. The image "violence" score is used for weapon threats. | G18 |
| 17 | **Suicide and self-harm** (merged June 2026) | **Low** | Text and image self-harm categories are both checked, with strict "intent" and "instructions" thresholds. Dark-humour memes are common, but encouraging content is unlikely to pass. | G10 |
| 18 | **Cyberflashing** (new, 2026) | **Low** | No DMs. A sexual image could only be posted publicly, where the sexual-image filter applies. Comments are text only. | G2 |
| 19 | **Foreign interference** | **Negligible** | No political targeting. The house agent blocks political topics. | none |
| 20 | **Animal cruelty** | **Low** | The graphic-violence image check covers it in part. | none |
| – | **Other (non-priority) illegal content**, for example threatening communications, false communications, **sending flashing images to people with epilepsy** | **Low** | Threats are covered by text checks. Uploaded GIFs and videos are **not** checked for flashing, and the audience likes arcade effects. | G13 |

**Overall:** most kinds are Negligible or Low. **CSAM, hate and harassment are Medium.** The main reasons are anonymous media uploads, a teenage audience, and image moderation that is free but has known blind spots. Ofcom's measures for medium-risk services (strong content moderation, accessible reporting and complaints, clear terms) therefore apply in full.

## 6. Gaps and fixes (illegal content)

The full ranked list, covering all three assessments, is in `docs/compliance/README.md`. The items here are the illegal-content ones.

| ID | Gap | Fix | Owner | Priority |
|---|---|---|---|---|
| G1 | **Procedure now written: `csam-procedure.md` (28 Nov 2026). Still open: NCA portal registration (Cormac), instant alert (tech-lead), webhook (Cormac).** Before: nothing said who reports to the IWF / NCA / police, how quickly, or what evidence is kept. `moderation_incidents` reach a human only through the daily digest, and its Discord webhook (owner action 6) is not confirmed set. Without the webhook the digest is stored but nobody is told. | Write the procedure (legal-compliance and community-manager). Send an immediate alert on every new incident or "child" report (tech-lead). Confirm the webhook is set (Cormac). Ask a lawyer about evidence handling (README, Q2). | legal-compliance, tech-lead, Cormac | **P0** |
| G2 | **Image moderation cannot recognise CSAM.** There is no known-CSAM hash matching, and OpenAI's image check does not score minors. Anonymous users can upload. | (a) **Cormac decides:** require a registered (email or OAuth) account for image and video uploads. Free, but adds friction. (b) **Cormac decides:** add known-CSAM hash matching. Tech-lead to price the options (for example Cloudflare's CSAM Scanning Tool, Microsoft PhotoDNA, IWF Hash List membership). Some may be free; availability not yet checked. **30 Nov 2026 (D-014):** PhotoDNA not pursued; Cloudflare's CSAM Scanning Tool switched on (30 November 2026). It scans cached content, not uploads before publishing, so the pre-publish gap stays open. (c) Keep videos held for review (already done). | tech-lead, Cormac | **P0** |
| G3 | **Terms and complaints fall short of the Act.** The terms do not explain how users are protected from illegal content, that proactive technology (OpenAI) is used, or how complaints and appeals work. There is **no route to appeal** a removal or suspension. Report reasons lack bullying, self-harm, terrorism and scam. | Update `src/data/legalPages.js` (legal-compliance drafts, Cormac approves). Add an "Appeal a decision" kind to `/takedown` and set target response times (tech-lead, community-manager). Add the missing report reasons (tech-lead; a migration is needed, so Cormac's OK is needed). | legal-compliance, tech-lead, community-manager | **P0** |
| G4 | **Real-person photo memes** (bullying, intimate images). "Photo of me" is only on `/takedown`. | Add a "This is me / someone I know" reason to the report sheet that hides the item after 1 report, as "child" does. | tech-lead, community-manager | P1 |
| G7 | **Held videos sit in the public bucket** before review. The URLs are unguessable, but the files are public. | Keep videos in `quarantine` until approved, then copy them out. | tech-lead | P1 |
| G8 | **Turnstile bot-check keys and the digest webhook are not confirmed set** (owner actions 5 and 6 in `instructions.md`). | Cormac sets the keys and the webhook (free). | Cormac | P1 |
| G9 | **No hate or extremist symbol detection in images.** | Later, a paid provider. The Sightengine adapter already exists in `moderation.js`. Cormac decides when money allows. | tech-lead, Cormac | P2 |
| G12 | **Multiplayer nicknames are unmoderated.** | Apply the shared local blocklist to nicknames. | tech-lead | P2 |
| G13 | **No check for flashing content** in uploaded GIFs and videos. | Community-manager watches for it. Tech-lead looks at a simple flash-rate check. | community-manager, tech-lead | P2 |
| G14 | **No user block or mute.** | Not a code requirement at our size. Reconsider if harassment reports grow. | community-manager | P2 |
| G15 | **No named target times for handling reports, and no record of moderator cover.** | **Done on paper 28 Nov 2026:** targets and cover are in `README.md` ("Moderator cover and target times") and in the terms (section 9). "Involves a child": hidden at once, a person checks within 24 hours (1 hour in cover hours), NCA report within 24 hours. This is me / Self-harm / Terrorism: 24 hours. Others and takedowns: 72 hours. Appeals and complaints: 7 days. Cover: Cormac Browne plus moderators, queue checked at least every 24 hours; uploads switched off if there is no cover. **Still open:** counts from the moderation tables (community-manager, next review). | community-manager | P1 |
| G16 | **We don't know the first date users could post.** | Find it in git history and add it to section 1. | tech-lead | P2 |
| G18 | **OpenAI's general `illicit` text category is not used** (drugs and weapons sales). | Add `illicit` to `TEXT_MODERATION.thresholds`. | tech-lead | P2 |

## 7. Measures from Ofcom's Illegal Content Codes (user-to-user)

| Measure (summary) | Status |
|---|---|
| Name an individual accountable for illegal-content duties | **Yes.** Cormac Browne, owner (section 8). |
| Content moderation that reviews suspected illegal content and takes it down swiftly | **Yes** (controls 2–6). Target times and CSEA procedure written 28 Nov 2026 (G15, G1); instant alert being built. |
| Reporting that is easy to find and use | **Yes** on memes, comments, battle entries and profiles. New reasons being built (T-030). |
| Complaints procedure, including appeals against removal | **Being built** (T-030): "Appeal a decision" on `/takedown`, explained in terms section 8. |
| Terms of service that explain illegal-content protections, clearly and accessibly | **Written** 28 Nov 2026 (terms sections 5–9 in `src/components/LegalInfoPage.jsx`), live after QA. |
| Remove accounts of proscribed organisations | **Yes, in the terms** (section 6). Done through suspension. |
| Report CSEA content to the NCA (s.66, in force 7 Apr 2026) | **Procedure written** (`csam-procedure.md`). NCA CSEA-IRP registration applied for 28 Nov 2026, **approved 10 Dec 2026** (Cormac is Organisation Administrator; NCA guidance pack received, to be read before first use); SI 2026/268 reg. 4(1) requires it before our first report. |
| Hash matching for CSAM (Ofcom recommends it for services at high risk, and for some others) | **Not in place** (G2). Cloudflare's CSAM Scanning Tool switched on 30 November 2026 (D-014); it only covers content served through the cache, after publishing. We rate CSAM Medium, not High, but this is the most serious gap. |
| Keep written records and review them | This document. |

## 8. Sign-off

- Assessment made by legal-compliance, 28 Nov 2026.
- Updated for D-010 by legal-compliance, 28 Nov 2026.
- **Accountable person:** Cormac Browne, owner, 28 Nov 2026. Approved the fix plan and the safer option for Q1–Q5 (D-010, `ops/decisions.md`).
- **Review by:** when the under-16 ban regulations are published, or 1 Jun 2027, whichever is first.

## Sources (checked 28 Nov 2026)

- Ofcom, Risk Assessment Guidance and Risk Profiles: https://www.ofcom.org.uk/siteassets/resources/documents/online-safety/information-for-industry/illegal-harms/risk-assessment-guidance-and-risk-profiles.pdf
- Ofcom, Illegal content duties under the Online Safety Act: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/illegal-content-duties-under-the-online-safety-act
- Ofcom, Quick guide to online safety risk assessments: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/quick-guide-to-online-safety-risk-assessments/
- Ofcom, Statement: New priority offences, serious self-harm and cyberflashing (25 June 2026): https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/statement-new-priority-offences-serious-self-harm-and-cyberflashing
- Ofcom, Online Safety industry bulletin, June 2026: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/online-safety-industry-bulletins/online-safety-industry-bulletin-june-2026
- Ofcom, Duty to report CSEA content: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/duty-to-report-child-sexual-exploitation-and-abuse-csea-content-know-the-rules-and-how-to-comply
- SI 2026/268, CSEA Content Reporting Regulations 2026: https://www.legislation.gov.uk/uksi/2026/268/regulation/2/made
- Ofcom, Pressing platforms to prioritise safety by design (year 2 risk assessments): https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/pressing-platforms-to-prioritise-safety-by-design-scrutinising-year-2-risk-assessments
