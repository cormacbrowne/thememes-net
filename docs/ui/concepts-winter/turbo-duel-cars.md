# Concept (b): Fictional Car Stat-Duel Card Game

## Three Original Name Proposals (Never "Trumps")
1. **Neon Dyno Duel** *(Chosen)* — Feels distinctly 80s garage-arcade; immediately communicates dyno sheet head-to-head stat clashes.
2. **Redline Specs** — Snappy motorsport vibe.
3. **Turbo Stat Clash** — Playful arcade framing.

## 100-Point Stat Budget & Game Rules
Every card has **5 stats**, and their sum MUST equal **100 points** (validated in the card creator with a live remaining-points gauge `0..100`):
- **Boost** (top-end launch, `5..35`)
- **Grip** (corner stability, `5..35`)
- **Drift** (style angle, `5..35`)
- **Neon** (underglow flex, `5..35`)
- **Chaos** (meme-factor unpredictability, `5..35`)

### How It Plays
- 2 players (human vs CPU or pass-and-play / room) get equal decks of Neon Dyno cards.
- Active caller picks one stat (`"I challenge Grip!"`). Higher number wins both cards into their deck; ties go into a middle pot won on the next round.
- **No M$ stakes or gambling** — purely wins, streaks, and garage collector badges!

## Card Creator UX
- Pick one of 6 original SVG/vector car silhouettes (`Wedge Coupe`, `Winged Hatch`, `Midnight Cruiser`, `Cyber Van`, `Rally Buggy`, `Hover Prototype`) + custom paint accent + neon plate (`8 chars`).
- Five paired `+ / -` sliders locked to a shared **100-Point Dyno Budget**: raising `Boost` by 3 either spends remaining pool points or suggests trimming another stat cleanly.
- Runs `checkTexts` on the custom car name before adding it to your local garage deck (`localStorage`).

## Starter Deck (8 Fictional Neon Cars — Total 100 pts each)
| Car Name | Type | Boost | Grip | Drift | Neon | Chaos | Total |
|---|---|---:|---:|---:|---:|---:|---:|
| **Synthwave Wedge-84** | Wedge Coupe | 28 | 19 | 24 | 21 | 8 | 100 |
| **Pixel Turbo Hatch** | Winged Hatch | 21 | 27 | 22 | 16 | 14 | 100 |
| **Midnight Taxi MkII** | Cyber Sedan | 17 | 20 | 18 | 22 | 23 | 100 |
| **Toaster Box GT** | Cube Van | 11 | 15 | 14 | 26 | 34 | 100 |
| **Laser Drift Interceptor** | Wedge Coupe | 25 | 18 | 31 | 18 | 8 | 100 |
| **Solar Dune Runner** | Rally Buggy | 20 | 28 | 21 | 12 | 19 | 100 |
| **Cassette Courier Van** | Cyber Van | 14 | 17 | 16 | 29 | 24 | 100 |
| **Zero-G Prototype X** | Hover Concept | 30 | 22 | 12 | 27 | 9 | 100 |
