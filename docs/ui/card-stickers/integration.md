# Integration Notes — Wave 1: Christmas + New Year 2027 Cards (`gemini/card-stickers`)

## 1. `api/card-og.js` — Text filter & OG metadata updates
- **Personal message (`card.msg`) & `checkTexts`:**
  - `src/data/xmasCards.js` already runs `checkTexts([card.to, card.from, card.top, card.bottom, card.msg])` inside `cardTextProblem(card)` (called by `normalizeCard` and `decodeCard`).
  - However, `api/card-og.js` should explicitly run `checkTexts` or rely on `decodeCard(code)` AND should include `card.msg` in any explicit OG text check if you render `card.msg` into `og:description`:
    - New encoded fields in `/c/<code>`:
      - `card.msg` (wire key `m`, max 200 chars, filtered by `cleanCardText` + `cardTextProblem`)
      - `card.theme` (wire key `t`: `'ny'` → `'newyear'`, omitted for `'xmas'`)
      - `card.stickers` (wire key `st`: array of up to 8 `[id, x, y, s, r]` tuples; IDs validated against `STICKER_IDS`)
- **Theme-aware OG title & description in `api/card-og.js` (~lines 41–43):**
  - Update `title`:
    ```js
    const isNewYear = card.theme === 'newyear' || pic.theme === 'newyear';
    const title = isNewYear
      ? `🪩 A Happy New Year 2027 meme card${card.to ? ` for ${card.to}` : ''}${card.from ? ` from ${card.from}` : ''}`
      : `🎄 A meme Christmas card${card.to ? ` for ${card.to}` : ''}${card.from ? ` from ${card.from}` : ''}`;
    ```
  - Update `desc`:
    - If `pic.aiGenerated` is `false` (the 4 `svgScene` vector cards, indexes `48..51`), avoid claiming `"AI-generated picture"`; use `"Original neon meme card. Tap to open your card..."` instead.
    - Optionally include a truncated preview of `card.msg` in `desc` after verifying `checkTexts` passes.

## 2. Optional SEO / Route Copy
- `/cards/christmas` already routes to `XmasCardsPage`.
- If desired, add a `/cards/new-year` rewrite in `vercel.json` + `src/data/seoRoutes.js` pointing to `XmasCardsPage` (which already supports `?theme=newyear` or could accept a `defaultTheme` prop).
