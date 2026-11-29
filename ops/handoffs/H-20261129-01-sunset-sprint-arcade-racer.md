# Handoff H-20261129-01: Sunset Sprint becomes a proper 80s arcade road racer

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `../thememes-net-gemini` on `gemini/sunset-sprint-racer`

---
### Copy from here

You are working on thememes.net. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them.

**Goal:** Make Sunset Sprint (our 80s sunset driving game) look and feel like a classic late-80s arcade road racer: a sprite-scaled pseudo-3D road with curves and hills, roadside palm trees, big trucks in the traffic, and a proper start sequence. It must stay our own game: original art, names and sound, drawn in code.

**Originality rule (legal, must follow):** this is a game *in the genre*, not a copy of any existing game. Do not use another game's name, logo, car model or brand (no Ferrari or any real car badge), its music, its course or stage names, its map layout or its characters. Every sprite is drawn on canvas by our own code. Real car brands and logos are banned site-wide.

**You may change only these files:**
- `src/components/SunsetSprintGame.jsx`
- `src/components/SunsetSprintGame.css`
- `src/utils/sunsetSprintEngine.js`
- `tests/vitest/sunsetSprint33_22.test.js` (update and add tests)
- `docs/ui/sunset-sprint-racer/` (screenshots, new)

**Do not touch:** `src/App.jsx`, `src/utils/soundEngine.js`, `src/data/deloreanEras.js`, `vercel.json`, `index.html`, anything else. If you need a new sound, use the existing `sfx` events and list what you'd want in your report; don't add sounds.

**Steps:**
1. **Road:** replace the flat road with a segment-based pseudo-3D road (projected segments, about 200 visible). Add curves that push the car outwards (centrifugal), and hills (the road crests and dips; sprites hide behind crests). Alternate rumble strips (red/white) and road shading every few segments for that speed flicker. Keep the 3 lanes and current collision feel.
2. **Scenery:** roadside sprites scaled by distance: palm trees (several shapes, both sides, dense on beach stages), original billboards with meme jokes, lamp posts, a beach/sea strip on one stage, desert rocks on another. Parallax layers on the horizon (sun, mountains/skyline, clouds) that slide sideways on curves.
3. **Traffic:** add trucks (wide, slow, tall, block the view of the road behind) and keep the cars. Traffic changes lanes now and then. Hitting a truck spins you out (short spin, speed drop) rather than an instant end.
4. **Start sequence:** before the run: car on a start line with a banner and a crowd strip, a 3-2-1 light countdown (red, red, green, GO!) with the existing countdown/start `sfx`, no driving until GO. Revving early just shakes the car. Respect `prefers-reduced-motion` and lite mode (no shake, fewer sprites).
5. **Stages:** each checkpoint changes the scenery palette (sunset beach → neon city → desert dusk → night highway), with a "CHECKPOINT" banner and time bonus (keep current numbers). Vary palettes per stage; neon is an accent, not everything.
6. **Player car:** a bigger, better rear-view car sprite with tilt on curves, brake lights when slowing and tyre smoke on spin-outs. Keep the existing car picker (car ids from `deloreanEras.js`).
7. **Performance:** 60fps on a mid phone. Reuse objects, no allocation in the draw loop, cap the device pixel ratio at 2. Pause when the tab is hidden (as now).
8. Keep: score, best score key, timer, cassettes, radio, controls (keyboard, touch, on-screen buttons), pause and game over. Mobile-first: works at 390×844 portrait.

**Done when:**
- [ ] `npm run lint`, `npm run build` and `npm run test:unit` pass
- [ ] Engine tests cover: countdown blocks input until GO, curves push the car outwards, a truck hit spins out (not game over), the stage palette changes at a checkpoint
- [ ] Screenshots at 390×844 and 1280×800 in `docs/ui/sunset-sprint-racer/`: start line, mid-curve with palms and a truck, a hill crest, two different stages. Take them with `blockStorage(page)` from `tests/storageStub.js`
- [ ] No real brands, logos or other games' names/assets anywhere
- [ ] Committed on `gemini/sunset-sprint-racer`. Do not merge or push to main.

**Finish with the HANDOFF REPORT format from `AGENTS.md`.**

### Copy to here
---

## Report
_(paste Gemini's report here when it comes back)_

## Review
- design-director:
- audio-director: (only if sfx use changed)
- legal-compliance: originality check
- tech-lead:
- qa-reviewer:
