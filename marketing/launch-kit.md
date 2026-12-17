# THE MEMES.net launch kit (T-027, 28 Nov 2026)

Drafts for **Cormac to post himself, from his own accounts**. Edit them into your own voice; don't post them word for word everywhere. Every post says plainly that you made the site.

## Ground rules (every channel)
- **Say you made it.** "I made this" goes in the post or the first comment, every time.
- **No vote asking.** Don't ask friends, family or Discord to upvote or comment. No vote rings, no second accounts, no posting as a "user who found this". Reddit, HN and Product Hunt all detect it, and it's against our rules anyway.
- **Leave the Retro Casino out.** No casino game names, no slots, roulette, cards-for-chips, bingo, derby, Oracle Ball or coin pusher in any post or screenshot. Never "win", "cash", "odds", "jackpot". Link to a specific tool or game, not to `/games`, because the lobby shows the casino at the bottom.
- **Also leave out MEMEDAQ '86** for now: legal still has an open item on its ticker names.
- **Claims you can use** are only the ones in the "Approved claims" table at the end. Don't use "#1", "best", "millions", "no watermark" (exports carry a small www.thememes.net mark), or "no sign-up" for AI captions (3 free a month without an account, then sign-in).
- **No money angle.** The site is on Vercel Hobby (non-commercial). Don't mention ads, sponsorships, premium plans or "support me" links.
- **No real people, brands or characters** in screenshots or clips. Crop out anything that shows them.
- **One channel per day**, and stay around for 2–3 hours after posting to answer comments. Don't delete and repost a post that did badly.
- **Tag links** with the UTM in each draft (see `marketing/4-week-plan.md`). On Hacker News, post the clean URL.

Times are UK (GMT in December). US East Coast = UK minus 5 hours.

---

## 1. Reddit

Use your own long-standing Reddit account. If it's new or has little karma, comment in each community for a week or two first; many subs filter new accounts.

> **Rule checks (28 Nov 2026):** web search could not retrieve the current official sidebars for these subs. What it found is noted below, with how sure it is. **Before posting, open the sub's sidebar and "Rules" page and read them in full.** If a rule says no self-promotion, don't post there.

### 1a. r/SideProject
- **Rule found:** no official rule text retrieved. Community norm reported by users: it's for sharing what you built *and asking for feedback*; pure ads get downvoted. Several guides list it as one of the friendlier subs for makers. (Don't confuse it with r/sideprojects, a different sub with a "no excessive self-promotion" rule.)
- **When:** Tuesday 1 Dec, 14:00–16:00 UK.
- **Link:** `https://www.thememes.net/?utm_source=rd_sideproject`
- **Title:** I made an 80s neon meme maker + browser arcade as a side project. Looking for feedback on the meme maker.
- **Body:**
  > Hi all, I'm Cormac and I made THE MEMES.net: a meme feed, a meme maker and a bunch of small browser games, all in an 80s neon arcade look.
  >
  > What's there:
  > - A meme generator: 48 meme templates (each one a new AI-made picture of a classic format, not the original photo), or upload your own picture or GIF. You can make and download a meme without an account. Downloads have a small watermark.
  > - GIF captions: your text gets added to every frame in the browser, so the GIF stays animated.
  > - An AI caption writer: type an idea, get three captions (3 free a month without an account, 25 if you sign in).
  > - A Daily Caption Battle: one picture a day, everyone writes a caption, votes decide the top one.
  > - Small games: a space shooter, a snake game, a light-cycle duel you can play 2-player on one phone, pinball, a match-3.
  >
  > All the sound effects and music are synthesised in the browser with the Web Audio API; there are no audio files.
  >
  > What I'd love feedback on: is the meme maker obvious on a phone? What's the first thing that confused you?
- **Don't:** post the same text to other subs the same week; add a list of every game; mention the casino section.

### 1b. r/WebGames
- **Rule found (from a mirror of the r/WebGames wiki, may be out of date):** people posting their own self-made games are limited to **once a week**, the repost rules still apply, and **you may not advertise your website in the post title**. A 2026 browser-games blog says the sub expects you to be a community member for a while before posting your own work (unconfirmed).
- **When:** Saturday 5 Dec, 15:00–17:00 UK (US weekend morning). One game per week.
- **Link (straight to the game, not the lobby):** `https://www.thememes.net/games/meme-invaders?utm_source=rd_webgames`
- **Title:** Meme Invaders '86 – a retro space shooter where the shields crumble pixel by pixel and every 5th wave is a boss
- **First comment (post it straight away):**
  > I made this. It's free in the browser with no download or account. Arrow keys / A-D + Space on desktop, touch drag on phones, gamepads work too. Every fifth wave the boss is built from the top-voted meme on the site that day. Sound effects are synthesised live with Web Audio. Feedback welcome, especially on the phone controls.
- **Next weeks (one per week):** Grid Riders (`/games/grid-riders`, "light-cycle duel, 2 players can share one phone face to face"), then Neon Serpent (`/games/neon-serpent`).
- **Don't:** put "THE MEMES.net" in the title; post more than one game a week; link to `/games`.

### 1c. r/InternetIsBeautiful
- **Rule found:** official rules not retrieved. A moderator-style comment from 2025 mentions **"No Aggregations or Collections"** (unconfirmed). Makers report that a single, clearly useful or delightful site does well there. So post **one tool**, not the whole site.
- **When:** Sunday 13 Dec, 15:00–17:00 UK.
- **Link:** `https://www.thememes.net/fake-cracked-iphone-screen?utm_source=rd_iib`
- **Title:** A fake cracked phone screen that runs in the browser: sparks come out of the cracks and every tap adds a new impact
- **First comment:**
  > I made this. It's a parody screen: nothing is installed or changed on the phone and nothing is sent anywhere. On iPhone, add it to the Home Screen first for true full screen. Triple-tap the top-left corner to get out.
- **Don't:** use a brand name in the title; say "prank your boss"; link to the prank hub (that's a collection).

### 1d. r/MemeTemplatesOfficial (meme-maker sub) (on hold: legal library review)
- **Rule found:** rules text not retrieved; the sub has a pinned "How to use this subreddit" post. **Read it first.** The sub exists to share blank templates, so the post must be a useful template, not an ad.
- **When:** Wednesday 9 Dec, 14:00–16:00 UK.
- **Post:** the blank image itself (download it from `https://www.thememes.net/templates/two-buttons-meme-template`). Upload the picture, don't post a link.
- **Title:** Two Buttons, redrawn from scratch as an original image (free to use)
- **First comment:**
  > I made this version for my site, THE MEMES.net. It's an AI-generated picture of the classic format, not the original photo, so it's free to use. If you want the caption boxes lined up for you, the generator is here: https://www.thememes.net/templates/two-buttons-meme-template?utm_source=rd_memetemplates
- **Don't:** post more than one template a week; post templates that show a real person; claim it's "the original".

---

## 2. Product Hunt
- **Rule notes:** Product Hunt penalises vote begging and bought upvotes; ask for feedback, not votes. Its launch guide says most top products had a first comment from the maker. Tagline limit is widely reported as 60 characters; check the form.
- **When:** Tuesday 15 Dec, live at 08:01 UK (00:01 Pacific). Clear the day to answer comments. Not the same day as any Reddit or HN post.
- **Link:** `https://www.thememes.net/meme-generator?utm_source=ph_launch`
- **Name:** THE MEMES.net
- **Tagline (53 chars):** Make memes, caption GIFs and play retro browser games
- **Description (≤260 chars):**
  > A free meme maker and browser arcade in an 80s neon look. Pick from 48 AI-made templates or upload a picture or GIF, add your text (or let AI suggest three captions), then download or share. Plus a Daily Caption Battle and small retro games.
- **First comment (maker):**
  > Hi Product Hunt, I'm Cormac and I made THE MEMES.net.
  >
  > I wanted a meme maker that opens fast on a phone and doesn't make you sign up before you can try it. You can make and download a meme with no account (downloads have a small watermark). GIFs stay animated: the captions are drawn onto every frame in the browser.
  >
  > The templates are new AI-made pictures of classic formats rather than copies of the famous photos. The AI caption writer gives three ideas from one line (3 free a month without an account, 25 when you sign in).
  >
  > There's also a Daily Caption Battle (one picture a day, votes pick the top caption) and some small retro games. Every sound on the site is synthesised with Web Audio.
  >
  > I'd really like to hear what felt slow or confusing, especially on mobile.
- **Gallery shots (1270×760, design-director to approve):**
  1. The meme generator on desktop with a cleared B002 picture captioned (e.g. `public/seed/tpl-two-buttons.webp`, the robot), not a `public/meme-templates/` image, ("Go to bed early" / "Watch one more episode" / "Me at 1 AM", from the template's own examples), caption boxes visible.
  2. Today's Daily Caption Battle on a phone frame (390×844): the picture, three captions, the vote buttons. Use house-made captions only.
  3. Meme Invaders '86 mid-wave with the crumbling shields, cropped to the cabinet (no lobby, no casino tiles).
- **Don't:** ask anyone to upvote; launch on the same day as Hacker News; show the casino in any shot.

---

## 3. itch.io: not ready yet (needs a tech change)
- **Check result:** itch.io supports HTML5 games uploaded as a ZIP with an `index.html`. People host the game elsewhere by uploading a tiny `index.html` that loads it in an iframe (an itch moderator confirmed this works technically). itch staff have said they prefer direct uploads and discourage "External link" pages, so a page that only links out is risky.
- **Blocker:** our site forbids being framed by other sites: `vercel.json` sends `X-Frame-Options: SAMEORIGIN` and CSP `frame-ancestors 'self'`. An itch iframe would show a blank box.
- **Fix (tech-lead, later):** the planned `/embed/<game>` route (instructions 35.9g) that allows framing by `https://itch.io` and `https://*.itch.zone` for those pages only, with a "Play more at thememes.net" end card. CSP must change in both `index.html` and `vercel.json`. Until then, don't list on itch.
- **Draft listing (ready for when the embed exists):**
  - **Meme Invaders '86** — "A retro space shooter with crumbling pixel shields, a mystery bonus saucer and a boss every fifth wave. Keyboard, touch or gamepad. Made by Cormac for THE MEMES.net." Tags: retro, shoot-em-up, arcade, synthwave. Link back: `?utm_source=itch_invaders`.
  - **Grid Riders** — "Neon light-cycle duels: play the AI, or two players on one keyboard or one phone, face to face. Made by Cormac for THE MEMES.net." Tags: local-multiplayer, arcade, retro. `?utm_source=itch_riders`.
  - **Neon Serpent** — "Snake on a neon grid where each emoji does something: 🔥 speeds you up, 🗿 slows time, 💀 sheds tail. Made by Cormac for THE MEMES.net." Tags: snake, arcade, casual. `?utm_source=itch_serpent`.
  - Pricing: free, no donations prompt (Hobby plan is non-commercial).

---

## 4. Discord server listings: after the server exists
- **Status:** we don't have a Discord server yet (`src/config/social.js` → `discord` is empty). community-manager owns setting it up, with moderation and rules, before any listing.
- **Disboard rules (disboard.org/guidelines):** no auto-bump bots, bump by hand; don't reward or pressure members to bump or review; one review per person, no alt accounts; no swear words or NSFW in the public listing.
- **When:** once the server has rules, a mod team and a few channels. Any weekday evening, 18:00–20:00 UK.
- **Short blurb:** The official Discord of THE MEMES.net: share your memes, enter the Daily Caption Battle and talk retro browser games.
- **Long blurb:**
  > The community server for THE MEMES.net, the 80s neon meme maker and browser arcade made by Cormac. Post memes you made, get a reminder when the Daily Caption Battle opens, share high scores from Meme Invaders, Neon Serpent and Grid Riders, and tell us what to build next. House rules apply: keep it friendly and PG-13.
- **Don't:** use swear words in the listing; offer roles or rewards for bumps or reviews; list it as anything other than the official server.

---

## 5. Hacker News: Show HN
- **Rule notes (news.ycombinator.com/showhn.html):** Show HN is for something you made that people can try. No sign-up walls or landing pages. Don't ask for upvotes; HN detects voting rings. Titles: no caps, exclamation marks or superlatives.
- **When:** **Thursday 10 Dec, 14:00–16:00 UK** (09:00–11:00 US Eastern), the day after the r/MemeTemplatesOfficial post. Keep 3 hours free to answer.
- **URL:** `https://www.thememes.net/meme-generator` (no UTM: HN readers dislike tracking links; analytics sees `news.ycombinator.com` as the referrer).
- **Title:** Show HN: A browser meme maker and retro arcade with all sounds synthesised
- **Text:**
  > I made THE MEMES.net, a meme maker and set of small browser games with an 80s neon arcade look. You can make and download a meme without an account (downloads have a small watermark).
  >
  > Some bits that might be interesting here:
  >
  > - No audio files. Every sound effect, the soundboard and the background "radio" are synthesised at runtime with the Web Audio API (oscillators, noise and envelopes).
  > - GIF captions happen in the browser: the GIF is decoded with gifuct-js, the text is drawn onto each frame on a canvas, and it's re-encoded with gifenc, all on your device.
  > - The meme templates are new AI-generated pictures of classic formats, not the original photos.
  > - The AI caption writer is a small text model behind a Supabase Edge Function; the key never reaches the browser, and there's a monthly quota (3 a month anonymous, 25 signed in) to keep costs tiny.
  > - Stack: Vite + React 19 single-page app, Supabase (Postgres with row-level security, Storage, Edge Functions), Vercel serverless functions for share-card images and the live sitemap. Pages people search for are prerendered at build time.
  >
  > [Optional, keep if true for you: I built it with heavy use of AI coding assistants.]
  >
  > I'd welcome feedback on mobile performance and on anything that feels off.
- **Don't:** link the games lobby; mention the casino; argue with critics; post again if it sinks (HN allows a repost only rarely, and mods decide).

---

## Approved claims (checked against the code, 28 Nov 2026)

| Claim | Proof |
|---|---|
| 48 meme templates | `src/data/memeTemplates.js` (`MEME_TEMPLATES`, hidden ones excluded) |
| Templates are AI-made pictures of classic formats, not the original photos | `src/data/memeTemplates.js` header comment and FAQ |
| Make and download a meme without an account | `src/data/seoRoutes.js` `/meme-generator` copy (legal-scoped in T-025); download is local canvas export in `src/components/forge/forgeEngine.js` |
| Downloads carry a small www.thememes.net watermark | `forgeEngine.js` `exportMemeWithWatermark`, `stampArcadeCartridgeFooter` |
| GIFs stay animated; text drawn on every frame in the browser (gifuct-js + gifenc) | `forgeEngine.js` `burnInAnimatedGif`; `package.json` |
| AI caption writer gives 3 captions; 3 free a month anonymous, 25 signed in | `supabase/functions/_shared/aiCaptionCore.js` (`options: 3`); `supabase/migrations/20261119000001_ai_caption_quota.sql` |
| AI key never reaches the browser | `src/utils/aiCaption.js` header; `supabase/functions/ai-caption/index.ts` |
| No audio files; sounds and music synthesised with Web Audio | no audio files in `public/` or `src/`; `src/utils/soundEngine.js`, `src/utils/musicEngine.js` |
| Daily Caption Battle: new picture each UTC day, votes decide, top caption gets the Caption King frame and Hall of Fame | `src/utils/dailyCaptionBattle.js`; `/hall-of-fame` copy in `src/data/seoRouteCopy.js` |
| Meme Invaders '86: crumbling shields, bonus saucer, boss every 5th wave from top community meme | `src/data/seoRouteCopy.js` `/games/meme-invaders` |
| Grid Riders: vs AI or 2 players on one keyboard or one phone | `seoRouteCopy.js` `/games/grid-riders` |
| Neon Serpent emoji power-ups | `seoRouteCopy.js` `/games/neon-serpent`; `src/data/arcadeGamesCatalog.js` |
| Neon Meme Match: match-3, 10 levels | `seoRouteCopy.js` `/games/meme-crush` |
| Neon Meme Match: match 4 makes a laser, match 5 makes a rainbow bomb | `MemeCrushGame.jsx` lines 317–358 |
| Guess The Meme: 5 pixelated formats a day, same for everyone, share grid | `seoRouteCopy.js` `/games/guess-the-meme` |
| Cracked screen prank: sparks, tap adds impacts, nothing installed or sent, triple-tap top-left to exit | `seoRouteCopy.js` `/fake-cracked-iphone-screen` |
| 9 prank screens | `src/data/arcadeGamesCatalog.js` `BOSS_SCREENS_CATALOG` |
| Stack: Vite + React 19, Supabase, Vercel functions, prerender | `package.json`, `api/`, `scripts/prerender-seo.mjs`, `CLAUDE.md` §1 |

**Not allowed:** "#1", "best", "millions", "no watermark", "no sign-up" for AI beyond 3 uses, any casino or MEMEDAQ mention, any user or traffic numbers, "community of thousands", "free to use" / "free to reuse" about the template pictures.

## Sources for the rule checks
- r/WebGames wiki (mirror): https://axebps-redlib.hf.space/r/WebGames/wiki/index
- Browser game subreddits (2026): https://dinogame.gg/blog/best-browser-game-subreddits/
- r/InternetIsBeautiful launch report: https://www.indiehackers.com/post/353k-views-11-hours-at-the-top-of-subreddit-e8724aaa22
- r/SideProject norms: https://www.indiehackers.com/post/what-subreddits-have-you-found-that-actually-allow-and-encourage-self-promotion-864d4da1cd ; https://thehiveindex.com/communities/r-sideproject
- r/MemeTemplatesOfficial (mirror): https://axebps-redlib.hf.space/r/MemeTemplatesOfficial
- Show HN rules: https://news.ycombinator.com/showhn.html ; https://news.ycombinator.com/newsguidelines.html
- Product Hunt launch guide: https://www.producthunt.com/launch/preparing-for-launch
- itch.io HTML5 docs: https://itch.io/docs/creators/html5 ; iframe thread: https://itch.io/t/28193/html-game-question-can-i-have-an-iframe-to-a-game-im-hosting-elsewhere ; external links thread: https://itch.io/t/2780611/can-itchio-have-a-game-listing-that-isnt-hosted-on-itchio
- Disboard guidelines: https://disboard.org/site/guidelines
