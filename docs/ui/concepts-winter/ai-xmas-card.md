# Concept (d): AI-Personalised Christmas Card — "SANTA'S NEON TERMINAL"

## Flow: 4 Fun Questions -> Personalised Holiday Meme Card
Built as an optional mode on `/cards/christmas` (`XmasCardsPage`) that turns a 20-second Q&A into a shareable holiday card.

### The 4 Questions
1. **Recipient Vibe:** `[Best Friend / Exhausted Coworker / Sibling Rival / Group Chat]`
2. **How 2026 Actually Went:** `[Somehow Survived / Plot Twist Chaos / Locked In / Need A 3-Week Nap]`
3. **Festive Disaster Most Likely:** `[Burnt Roast / Tinsel Catastrophe / Secret Santa Socks / Forgot Batteries]`
4. **Card Energy:** `[Wholesome Neon / Deadpan Roast / Chaotic Goblin]`

## Calling Our Existing `ai-caption` Endpoint
- Instead of building a new server endpoint or paying for a second model API, clicking **Generate My Card** submits a structured prompt summary from those 4 answers + the selected card illustration descriptor (`CARD_PICTURES[idx].alt`) to our existing **`ai-caption`** Vercel/Supabase function (`POST /api/ai-caption` or existing client wrapper).
- **Guardrails:**
  - Client validates any optional custom recipient name via `checkTexts` *before* calling `ai-caption`, and runs `checkTexts` again on the returned caption before rendering into the URL/card!
  - Enforces the `200`-character message cap (`XMAS_CARD_MAX_MSG = 200`) and appends cleanly into the shareable `#c=...` card payload.
  - **Mandatory Disclosure Badge:** Every AI-built card renders a visible `"AI-generated"` pill tag on both the card preview and card viewer (`AGENTS.md` / House Rule compliance), never impersonating human-written celebrity quotes.
  - Rate-limited / cached per answer tuple in session storage so smashing regenerate doesn't spam API quota, with instant fallback to local curated `CARD_WISHES` if offline or throttled.
