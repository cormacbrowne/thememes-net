# Multiplayer Craps — Concepts (`gemini/craps-mp`)

## Concept 1 (Chosen): **NEON PIT RAIL // POINT PUCK & ANIMATED DICE**
- **What it looks like:** Deep dark cyber-felt table (`--tm-night-0`) framed by a subtle cyan rail, glowing **OFF / ON** point puck across the number track (`4 5 6 8 9 10`), dual animated neon SVG dice cubes that tumble on roll, and amber M$ wager badges on Pass, Don't Pass, Come, True Odds, and Field boxes.
- **How it feels to play:** Players rotate turns as **Shooter**; on seven-out the dice pass clockwise to the next player with a crisp callout banner. Everyone at the 2–4 player rail can stack chips on Pass/Don't Pass during Come-Out, add Come & Odds once a point is set, or fire one-roll Field bets anytime.
- **Wow moment:** Rolling a hot point on `5` or `9` with 2× True Odds loaded pops a neon `POINT HIT!` banner, lights up the number puck, and credits validated house M$ payouts cleanly with zero player-to-player transfers.

## Concept 2: **PURE TEXT LOG DICE FEED**
- **What it looks like:** Vertical betting buttons above a compact dice history log.
- **How it feels to play:** Fast clicking without spatial craps layout.
- **Why not chosen:** Loses the iconic tabletop craps geography (Pass / Don't Pass / Point numbers / Field / Come zones) that helps new players understand which bets work in Come-Out vs Point phase.

## Concept 3: **CASINO SIDE-BET WHEEL**
- **What it looks like:** Full hardways, horn, and hop-bet prop matrix crowding the table.
- **How it feels to play:** Dozens of tiny buttons on screen.
- **Why not chosen:** At `390×844`, prop overload breaks touch legibility; sticking to Pass, Don't Pass, Come, True Odds, and Field covers real multiplayer craps strategy while fitting comfortably on a phone.

## Why Concept 1 Wins
Concept 1 keeps all five core bets clear and large enough for thumbs (`44px+`), renders crisp SVG dice that respect `prefers-reduced-motion` and `.tm-lite-perf`, routes every single payout through `validateStakedGamePayout`, and strictly preserves play-money M$ rules.
