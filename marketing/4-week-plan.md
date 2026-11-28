# T-027 marketing push: 4-week plan (30 Nov – 27 Dec 2026)

**Goal:** more real visitors from search and from communities, at £0. **Baseline** (31 Oct – 27 Nov, `ops/reports/2026-11-28-search-console-baseline.md`): 27 clicks / 814 impressions; template pages 0 clicks from ~230 impressions at position 40–85. Drafts are in `marketing/launch-kit.md` and `marketing/social-posts.md`.

| Week | What goes out | Who | Target metric |
|---|---|---|---|
| **0 (before Mon 30 Nov)** | Deploy T-027 SEO change (template titles → "<Name> Meme Generator", hub links, `/meme-generator` FAQ). Fix the footer FAQ that still says "20 blank meme templates" (it's 48). Test that `?utm_source=test_t027` shows as `src` on `/admin/pulse`. | Max / tech-lead; analytics-lead | Test visit visible in Pulse. Deploy date logged in `ops/reports/` |
| **1 (30 Nov – 6 Dec)** | Search Console: request indexing for `/meme-generator`, `/templates` and 3 template pages. r/SideProject post (Tue 1 Dec). r/WebGames: Meme Invaders '86 (Sat 5 Dec). Create labelled house accounts on X and Bluesky; first 3 social posts. | Cormac (posts, accounts, Search Console); meme-content-lead + design-director (clips) | ≥100 visits with `src=rd_*`; ≥10 `forge_open` from them |
| **2 (7 – 13 Dec)** | ~~r/MemeTemplatesOfficial template post (Wed 9 Dec)~~ (on hold: legal library review). Show HN (Thu 10 Dec). r/InternetIsBeautiful cracked-screen prank (Sun 13 Dec). r/WebGames: Grid Riders. 3 social posts. | Cormac (posts and replies himself; nobody replies for him) | ≥300 tagged or referred visits (`src` + `ref_host`); `forge_export` per visit not worse than week 1 |
| **3 (14 – 20 Dec)** | Product Hunt launch (Tue 15 Dec, 08:01 UK). Secret Santa prank social clip (seasonal). r/WebGames: Neon Serpent. 2 social posts. Discord server only if community-manager has it ready (then Disboard listing). | Cormac; community-manager (Discord) | ≥200 visits `src=ph_launch`; template pages ≥100 impressions in GSC at average position better than 40 |
| **4 (21 – 27 Dec)** | Quiet Christmas week: no launches. 2 social posts (Daily Caption Battle, Guess The Meme). Read the results; pick what to repeat. | analytics-lead (report); growth-marketer (next plan) | Template pages ≥5 search clicks in the 28 days from deploy; "meme generator" query CTR read alongside T-025 |

**Rules for the whole month:** one community post a day at most; Cormac posts from his own accounts and says he made the site; nobody asks for votes; no casino or MEMEDAQ in any post; legal-compliance checks any post with a new claim, contest or giveaway before it goes out.

## How analytics-lead measures it
1. **Search Console** (Performance → Pages, filter `/templates/`): clicks, impressions, CTR and position for template pages, before vs the 28 days after the deploy date. Queries filter: contains "meme generator". Note that T-025 changed the `/meme-generator` title on 28 Nov; T-027 changes that page's body too, so read the "meme generator" query as one combined change, CTR compared at similar positions.
2. **Pulse** (`/admin/pulse`, Supabase `pulse` events): visits by `src` (from `?utm_source=` or `?ref=`) and by `ref_host` (referring site). Funnel per source: `view` → `forge_open` → `forge_export` / `publish_ok`, and `game_start` for game links.
3. **Umami**: referring domains only. Our Umami setup strips query strings from page URLs (`src/lib/umami.ts`, `data-exclude-search`), so **Umami will not show UTM tags**. Use Pulse for campaign numbers. (If we want UTMs in Umami too, that's a tech-lead change; not part of this task.)

## UTM convention
`https://www.thememes.net/<page>?utm_source=<channel>_<place>&utm_medium=<medium>&utm_campaign=t027`

- **`utm_source` is the one that counts.** Pulse records only `utm_source` (or `ref` if both are present), and only if it is **1–24 characters of letters, numbers, `_` or `-`**. Lowercase only.
- `<channel>`: `rd` Reddit, `hn` Hacker News, `ph` Product Hunt, `itch`, `dc` Discord, `x`, `bsky`, `tt` TikTok, `ig` Instagram, `yt` YouTube.
- `<place>`: the sub, listing or post, e.g. `rd_sideproject`, `rd_webgames`, `rd_iib`, `rd_memetemplates`, `ph_launch`, `dc_disboard`, `x_p01` … `x_p10` (post number from `social-posts.md`), `tt_bio`.
- `utm_medium`: `community`, `launch`, `social` or `bio`. `utm_campaign`: `t027`. These two are for our own records and future tools; Pulse ignores them.
- Hacker News gets the clean URL (referrer `news.ycombinator.com` is enough). Never tag internal links.
