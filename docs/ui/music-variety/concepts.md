# Concepts — Wave 3: THE MEMES FM Sound On & Musical Variety (`music-variety`)

## Context & Brand
80s neon cyber-arcade radio ("one neon sign in a dark room"). First-time visitors often miss the tiny 📼 button in the top bar, and tracks previously looped 1-bar patterns indefinitely. Defaulting to upbeat **Italo Disco '84** gives an instant arcade pulse, while A/B/A'/C song form + seeded per-bar variation + genuine celesta/glockenspiel/sleigh-bell Christmas arrangements keep listening fresh.

---

## Concept 1: **Neon "SOUND ON" Beacon Pill + 16-Bar A/B/A'/C Song Form** (CHOSEN)
- **What it looks like:** Before the visitor's first radio interaction (`tm_radio_engaged_v1` unset), `RadioToggleButton` renders as a glowing pink neon tube pill (`▶ SOUND ON`) in the navbar/reels bar with a gentle pulse (`animation: tm-radio-beacon-pulse`), completely static under `prefers-reduced-motion`, `[data-reduced-motion='on']`, `.tm-calm`, and `.tm-lite-perf`. Once tapped (or once the radio has been used once), it settles into a crisp compact `♪ ON` / `▶ SOUND` state pill with clear `aria-pressed` state, EQ bars when playing, and zero overflow at `390×844`.
- **How it feels to play:** Tapping `▶ SOUND ON` inside a user gesture immediately boots **Italo Disco '84** (new default when no stored preference exists), pulses the background glow to the kick, and plays structured 16-bar songs (`A` verse → `B` lift → `A'` variation → `C` breakdown/bridge) with 4-bar and 8-bar drum fills, dynamic bassline/arp motifs, and zero 4-bar loop fatigue across 64+ bars.
- **Wow moment:** Switching to December's **Jingle Synth** or **Sleighwave FM** (now in a lilting 6/8 waltz feel!) fills the room with sparkling celesta/glockenspiel leads, warm detuned pads, and crisp double-shake sleigh bells — 100% original procedural melodies with zero carol quotes.

## Concept 2: **Full-Width Bottom Mini-Player Banner on First Load**
- **What it looks like:** A persistent docked footer bar across the bottom of the screen advertising the radio.
- **How it feels to play:** Impossible to miss, big buttons.
- **Wow moment:** Shows live scrolling track ticker immediately.
- *Why not chosen:* Already have the 5-tab mobile bottom dock (`Home | Reels | + Create | Games | Profile`); adding another full-width bar eats viewport height and competes with `+ Create` and `Reels`.

## Concept 3: **Auto-Mute Cassette Popover Open by Default**
- **What it looks like:** Pop open the station picker dialog on initial load.
- **How it feels to play:** Immediately shows all stations.
- **Wow moment:** Visual cassette tape spinning right away.
- *Why not chosen:* Opening a modal/popover unprompted blocks content on 390×844 phones and feels intrusive.

---

## Why Concept 1 Wins
Concept 1 makes the play button unmistakable on first visit without stealing screen space or obstructing mobile navigation, respects every reduced-motion / lite-mode preference, shifts the default station cleanly to `italodisco` (respecting existing stored user choices), and upgrades `musicEngine.js` with true multi-section 64-bar composition and genuine Christmassy instrumentation.
