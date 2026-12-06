# T-047 Google Search review — 6 Dec 2026

Source: Google Search Console, domain property thememes.net, last 3 months (5 Sep – 4 Dec 2026).

## The numbers
| | Web | Images |
|---|---|---|
| Clicks | 55 | 0 |
| Impressions | 15,814 | 7 |
| CTR | 0.3% | 0% |
| Avg position | 11.7 | 49 |

Index: 123 pages indexed, 83 "discovered – currently not indexed", 3 "crawled – not indexed", 12 redirects (fine: non-www/http/trailing slash all 308 to the canonical), 1 404. Sitemap last read 30 Nov.

## What actually happened
1. **Google gave /meme-generator a trial for "meme generator" and we failed it.** 27–29 Nov: position 4.2–6.5, ~12,900 impressions, 11 clicks (0.09%). A normal result at position 4–5 gets roughly 5%, so ~600 clicks. From 30 Nov it fell back to position 40–58. This one query is 82% of all impressions.
   Why so few clicks: the head term belongs to known brands (Imgflip, Canva, Adobe Express, Kapwing); our snippet led with "Free … No Sign-Up", the same thing everyone says; and searchers want the famous photos, while we have 29 AI lookalikes. The page itself is fine for Google (server-rendered text, FAQ, JSON-LD, canonical).
2. **Our name works:** "thememes" 7 clicks from 70 impressions, position 2.1 (plus "tememes", "meme net").
3. **Where we already rank in the top 20, with almost no clicks yet:** horse racing (5.8), /rules (6.3), relatable memes (8.6), higher or lower (8.9), neon blackjack (10–16), programming memes (13.7), speed swipe (13.3), prank screens (17.9), blackjack (19.6). These are the fastest clicks to win.
4. **Template pages rank 30–60.** There are real searches for absolute cinema, trade offer, always has been, epic handshake, bell curve, is this a pigeon, waiting skeleton, lonely guy, change my mind, clown makeup and yes chad, but the pages are thin, so Google ranks them low.
5. **Google Images: practically zero (7 impressions).** For a meme site this is the biggest untapped channel.

## Shipped today (d17f940 on main)
- "Free" removed from every title, H1, kicker, meta description, footer link and share title (about 90 places). Casino-style games now say "play-money / no real cash" (legal cleared; bingo fixed as a condition).
- /meme-generator: "Meme Generator with AI Captions & GIFs".
- Templates: "<Name> Meme Generator & Template", which covers both search types.
- 11 titles over 62 characters trimmed so Google stops cutting them off.
- Left alone: long body copy in `src/data/seoRouteCopy.js` (~47 mentions of "free") and the FAQ answer "Does it cost anything? No.", which answers a real question.

On "free": all the "free …" queries together got about 200 impressions, mostly at position 25+. Dropping the word costs us almost nothing in search.

## Proposed enhancements (ranked by clicks per unit of effort)
1. **Google Images push** (image-studio + tech-lead, about 1 day). Image sitemap entries for templates and feed memes, descriptive filenames and alt text, `ImageObject` with `creator`/`license`/`acquireLicensePage` (gets the "Licensable" badge), and big preview images allowed (`max-image-preview:large`). Memes are searched visually; we get 7 impressions today.
2. **Make template pages worth ranking** (meme-content-lead, rolling). For each top format: what it means and where it came from ("what does always has been mean"), 6–10 example captions as text, variations, and the best community memes made with it. Add the formats GSC shows demand for that we lack: Upper Text Bottom Text, Am I Out of Touch, Jenga, Dos Equis-style, Most Interesting Man-style, all as original AI art. Target: positions 40 → 10–15 on 10 templates.
3. **Win the queries where we're already top 20** (growth-marketer, half a day). Richer intros and FAQs on the horse racing, blackjack, higher or lower, relatable and programming pages; `VideoGame` schema with screenshots; internal links from the feed to them. These move fastest.
4. **Seasonal page now:** "Christmas memes" plus Christmas meme templates (December demand peaks in the next 2 weeks). Fits the Sleighwave/advent battle work already done.
5. **Links from outside** (growth-marketer + community-manager). The head term needs authority we don't have. Every downloaded meme already carries the watermark; add an optional "made at thememes.net" link on share pages, TikTok clips (marketing/tiktok is ready), and Reddit/Discord posts of the Daily Caption Battle. No paid tools.
6. **Get the 83 unindexed pages indexed:** link meme pages `/m/<id>` from category pages and templates, run IndexNow after each batch (`scripts/indexnow-submit.mjs`), and resubmit the sitemap in GSC.
7. **Try "meme generator" again later.** We'll get another trial once the above lifts the page. Then it's the snippet plus what's above the fold that wins: famous-format lookalikes visible at once, and no gate before the first caption.

## Measure
Weekly in GSC: clicks; CTR on /meme-generator and template pages; Images impressions; indexed pages count. Target in 4 weeks: 30+ clicks a week (today: about 4).
