# Handoff H-20261124-01: Wave 2, fixes straight on main

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `C:\Users\corma\thememes-net` (main checkout) on `main`. **No worktree this time** (Cormac's call, 24 Nov 2026, D-008). Claude QA runs Sat 28 / Sun 29 Nov.

---
### Copy from here

You are Neon Orchestrator working on thememes.net, an 80s neon cyber-arcade meme site (Vite 8 + React 19 SPA in `src/`, Vercel functions in `api/`, Supabase). First read `AGENTS.md`, `GEMINI.md` and the "HOW AGENTS MUST WORK" section of `instructions.md`, and follow them. This is handoff H-20261124-01.

**How to work this time (Cormac's decision):** work directly on `main` in `C:\Users\corma\thememes-net`. Pushing to `main` deploys to production, so:
0. Confirm `git branch --show-current` says `main` (it's the only branch now). Never create or switch to other branches.
1. Before starting: `git status`. The checkout has uncommitted files in `ops/` and `innovation/` (Claude's notes). **Leave them alone: don't commit, stash, reset or delete them.** Stage only the files you changed (`git add <path>`, never `git add -A` / `git add .`).
2. `git pull --ff-only origin main` before each task.
3. **One task = one commit**, message `gemini(W2-<n>): <what>`, so any single task can be reverted.
4. Before every push: `npm run lint` and `npm run build` must exit 0; `npm run test:unit` must pass if you touched logic. If anything fails, fix it or revert your change; never push a red build.
5. Visual changes: take screenshots at 390×844 and 1280×800, save as `docs/ui/wave2/W2-<n>-<before|after>-<width>.png`.
6. If a task is unclear, too risky, or needs a forbidden file, **skip it and write why** in the handoff notes. Don't guess.

**Never (hard rules):** no Supabase migrations, Edge Function deploys or database writes; no edits to `supabase/`, `package.json` or the lockfile (no new dependencies); no spending, no new paid services, cookies, trackers or personal data; don't delete features, files or data; don't touch `vercel.json`, CSP in `index.html`, or DNS/domain settings (if a fix needs them, report it instead); no audio before a user gesture; reduced-motion and lite mode always win; moderation and report buttons must never get harder to reach; no AI images of real people, brands, logos or copyrighted characters; no changes to token economy (`tokenEconomy.js`), odds, stakes or payouts. Edits to `src/App.jsx` and `src/index.css` must be small and targeted (follow the CSS cascade rule).

---

## Tasks (do them in this order; urgent ones first)

### W2-1 URGENT: Meme of the Day voting is hard to use
Files: `src/components/BattleHeroCard.jsx`, `src/components/DailyCaptionBattleModal.jsx` (+ their CSS in `src/index.css` if needed).
Cormac says voting on the meme of the day / Daily Caption Battle is a poor experience and hard to do. Make it obvious and quick:
- First check it as a visitor on a phone (390×844) and on desktop: write down each step and every snag (vote buttons too small/hidden, needs scrolling, unclear which caption you're voting for, no feedback after voting, needs sign-in without saying so, etc.).
- Target: from the home page, a visitor can vote in **one tap** on the card or at most two (open → vote). Each caption gets a big, clear vote button (min 44×44px tap target), the chosen one is highlighted, there's instant feedback ("Vote counted!") and the current standings after voting. If sign-in is needed, say so plainly at the button, not after.
- Keep the existing vote API / Supabase calls and one-vote-per-user rules exactly as they are; change the UI only.
- Keyboard and screen-reader friendly (real `<button>`s, `aria-pressed`, visible focus).

### W2-2 URGENT: Share links say `thememes.net`, link doesn't work
When sharing (e.g. by text message) the message shows `thememes.net` and the link fails. Use the full canonical address **`https://www.thememes.net`** everywhere a link is shared.
- **Start in `src/utils/shareText.js`** (`linkSafeShareText`, tested by `tests/unit/shareText.unit.mjs`): it currently swaps the brand name for bare `thememes.net`. Change it to produce `https://www.thememes.net` and update the test.
- Add one constant, e.g. `export const SITE_URL = 'https://www.thememes.net'` in `src/utils/` (or reuse one if it exists), and use it in every share text, `navigator.share({ url, text })`, `sms:` link, copy-link button and share-card text.
- Known spots to check: `src/components/CreatorProfilePage.jsx:113` (fallback `https://thememes.net`), `src/utils/socialKitCanvas.js:48`, `src/components/BossKeyOverlay.jsx:1200`, plus every file using `navigator.share` / `sms:` (`ArcadeLobby`, `DailyCaptionBattleModal`, `GameShell`, `GuessTheMemeGame`, `HigherOrLowerGame`, `multiplayer/MultiplayerRoom`, `forge/forgeEngine.js`, `GameRouter`). Grep for `thememes.net` and `location.origin` in `src/` and `api/`.
- Shared text must include the full `https://www.…` URL so phones turn it into a link.
- Leave `src/utils/securityGuard.js` allowed-origins list as it is. If you find that `thememes.net` (no www) doesn't redirect to www, **report it** (it's a Vercel domain setting, Claude will handle it).

### W2-3 Remove "shitposts" from site descriptions
- `src/data/seoRouteCopy.js:165` ("chaotic late-night shitposts"), `src/data/seoRoutes.js:496` ("community shitposts") and `src/components/SeoDiscoveryFooter.jsx:117` ("Dank Memes & Shitposts"). Replace with clean, funny wording (e.g. "chaotic late-night memes", "community chaos"). Keep the meaning and length roughly the same.
- Grep the whole repo (`src/`, `api/`, `scripts/`, `public/`, `index.html`) case-insensitively for `shit`, `crap` and other swear words in any **site description, meta tag, title, OG text or prerendered copy**, and clean them too. List every change in the notes. (Don't change user content or meme captions in data files without listing them for review.)

### W2-4 Profile graphics look cluttered
Files: `src/components/PlayerProfileModal.jsx/.css`, `src/components/CreatorProfilePage.jsx/.css`, `src/components/HouseBadge.jsx/.css`, `src/components/PixelAvatar.jsx`, `PixelAvatarPicker.jsx`.
Cormac: the profile icons all look cluttered and not great. Make the profile look clean and premium ("one neon sign in a dark room": one accent, lots of dark space):
- Fewer icons at once: show the 3–6 most important badges/stats, put the rest behind "See all".
- Consistent icon size, spacing and alignment on a grid; one icon style (no mix of emoji + pixel + outline in the same row).
- Clear hierarchy: avatar + name first, then key stats, then badges.
- Use the `--tm-*` design tokens in `src/index.css`; no new colours outside them.
- Before/after screenshots at both sizes are required for this one.

### W2-5 / W2-6: NOT FOR GEMINI
Claude already has these fixes on an unmerged branch (`claude/vault-error-fix`). **Do not edit `src/components/ArcadeErrorBoundary.jsx`, and don't touch the Token Vault error code in `src/App.jsx`.** Skip straight to W2-7.

### W2-7 `LazyCompanionRow.jsx` resilience
`src/components/LazyCompanionRow.jsx` (changed recently, so first check whether this is already done; if so, mark it done in your notes and move on): add a retry (once) for the lazy import and a local error boundary so a failed chunk hides that row instead of breaking the page.

### W2-8 General polish sweep (only if time remains)
Walk the main pages at 390×844: home feed, Meme Forge, Daily Caption Battle, games lobby, one arcade game, profile, settings. Fix **small, safe** issues only: overflowing text, tap targets under 44px, misaligned buttons, contrast below WCAG AA, broken links, console errors. One commit per page. Anything bigger: list it in the notes for Claude instead of doing it.

---

## When you finish: handoff notes for Max (required)
Write `ops/handoffs/H-20261124-01-REPORT.md` and commit it (it's the only `ops/` file you may create). For each task W2-1 … W2-8:
- Status: done / partial / skipped (and why)
- Commit hash(es) and files changed
- What you changed, in 2–4 plain lines, and how you tested it
- Screenshot paths
- Anything risky, anything you're unsure about, and anything Claude must review closely (especially: vote flow, share URLs, App.jsx edits)
- Final results of `npm run lint`, `npm run build`, `npm run test:unit` on the last commit
- Things you found but did not fix (for the backlog)

Then stop. Don't start other work.

### Copy to here
---

## For Max (not for Gemini)
- Claude QA weekend of 28–29 Nov: qa-reviewer on every `gemini(W2-*)` commit; design-director on W2-1, W2-4, W2-8; legal-compliance on W2-3 and anything touching votes; tech-lead on W2-5/6/7 and the App.jsx diff. Revert single commits if needed.
- W2-5/W2-6 were pulled from Gemini: the fix now lives only in tag `archive/vault-error-fix` (3c52fe8; Token Vault error, ArcadeErrorBoundary, test). Cherry-pick it onto main and QA it at the weekend. All local branches were deleted on 24 Nov at Cormac's request; unmerged work is kept as `archive/*` tags (b002-template-images, reload-guard-fix, t005-t006-combined, t006-safety-legal, vault-error-fix, gemini-site-polish-w1). The `/thememes-net-gemini` worktree folder was removed.
- If Gemini reports apex `thememes.net` doesn't redirect to `www`, fix in Vercel domains (tech-lead).
