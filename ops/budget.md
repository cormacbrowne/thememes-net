# Budget and plans

**Free first. No spending without Cormac's approval, and never above the monthly cap.** Upgrade only when growth forces it. Max can't raise the cap or add paid tools; only Cormac can (record it in `decisions.md`).

## Monthly cap
| Item | Value |
|---|---|
| Monthly cap for new or extra spend | **£0, until Cormac sets one** |
| Spent this month (on top of existing plans) | £0 |

## Current plans (Cormac to confirm the unknowns)
| Service | Plan | Cost / month | Limits that matter | Notes |
|---|---|---|---|---|
| Claude | unknown (Cormac to fill) | unknown | Weekly usage limit | Main team lane |
| Google Gemini / Antigravity | Gemini Pro (per brief) | unknown | Images up to ~100/day in the Gemini app per Google's help page; limits change | Builds, bulk, research, images |
| Vercel | Hobby | £0 | **Non-commercial use only**; function and bandwidth limits | Must move to **Pro before any ads, affiliate links or monetisation** |
| Supabase | Free | £0 | Small DB/storage/egress/Realtime limits; **project pauses after a period of inactivity** | Watch Realtime messages from multiplayer rooms |
| Umami Cloud | Free (Hobby) | £0 | Event/site limits | Cookie-free analytics |
| Domain (thememes.net) | — | unknown | — | Renewal date: Cormac to fill |

## Upgrade triggers (tech-lead watches these)
- **Vercel → Pro:** before monetising (required), or when Hobby limits are hit.
- **Supabase → Pro:** DB/storage/egress near 80% of the free limits, or pausing becomes a risk to users.
- **Realtime (Neon Wreckers online, 5 Dec 2026):** a live duel sends ~20 packets/s (10 each way) while both players are in, 1/s while waiting, and stops 3 s after the result. Tech-lead's estimate, from memory and not yet checked against Supabase's limits page: Free ≈ 2M Realtime messages/month and ≈ 100 msgs/s per project, so ≈ 200–400 duels/month and only ~2–4 at the same moment before all rooms (poker, serpent…) get throttled. Trigger for Pro (~$25/mo): Realtime messages at 50% of the monthly quota, or any throttling reports. Set a Supabase usage alert at 50%.
- **Anything else:** only with a cost/benefit note in `decisions.md`.

## Spend log
| Date | What | £ | Approved by | Decision ID |
|---|---|---|---|---|
