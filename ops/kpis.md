# KPIs

Defined by analytics-lead. Sources: Umami (U), Vercel Web Analytics (V, page views only, no custom events on Hobby), Speed Insights (S), `/admin/pulse` and Supabase (P). Event wiring: `src/lib/analytics.ts`.

| KPI | Definition | Source |
|---|---|---|
| Weekly visitors | Unique visitors, Mon–Sun | U / V |
| Returning visitors % | Visitors seen in a previous week ÷ weekly visitors | U |
| Memes made | `meme_created` events | U events |
| Memes published | Approved new memes in the feed | P |
| Battle entries / votes | `battle_entry` events; votes from Supabase | U / P |
| Game plays | `game_started {game}`, plus `prank_started {prank}` and `guess_the_meme_played` | U events |
| Shares | `share_clicked {channel}` | U events |
| Share-driven visits | Visits landing with `?ref=share` | U |
| Bounce % (top landings) | Prank screens, meme generator, home | U |
| Core Web Vitals | LCP / INP / CLS p75, mobile | S |
| Cost per 1,000 visits | Monthly spend ÷ (monthly visits ÷ 1,000) | `budget.md` + U |
| Real sign-ups | Accounts with a login (non-anonymous), total and new this week. Baseline: 3 on 29 Nov 2026, all Cormac's own test accounts. SQL: `select count(*) filter (where not coalesce(is_anonymous,false)) as accounts, count(*) filter (where not coalesce(is_anonymous,false) and created_at > now() - interval '7 days') as new_this_week from auth.users;` **Trigger:** the first time accounts go above 3, tell Cormac the ICO data protection fee is due (about £47/yr by direct debit; D-011). | P |

Anything not measurable yet is reported as **not measured**, never estimated without saying so.
