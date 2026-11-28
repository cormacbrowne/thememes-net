# Online Safety Act: Children's Risk Assessment

| | |
|---|---|
| **Service** | thememes.net (user-to-user, likely to be accessed by children: see `osa-childrens-access-assessment.md`) |
| **Record made** | 28 November 2026 |
| **Made by** | legal-compliance (AI agent), from the code |
| **Accountable person** | Cormac Browne, owner. Signed off 28 Nov 2026 |
| **Next review** | When the UK under-16 social media ban regulations are published, or by **1 June 2027**, whichever is first. Sooner before any significant change (ads, payments, DMs or chat, new UGC features, changes to casino games, age assurance) |
| **Status** | Version 1.1 (28 Nov 2026, D-010). **Late** (see below). Not legal advice. |

**D-010 update (28 Nov 2026).** Safer option taken for Q1–Q5, no lawyer (`README.md` "Decisions taken"). Being built under T-030 and counted only once live after QA:
- **Minimum age 16** for accounts and posting, self-declared at sign-up and first upload; under-16 answers refused. 13–15s may still browse, and nothing stops a 13–15 year old lying, so the age groups considered below stay the same.
- **Account needed to upload** images and video (cuts anonymous photo bullying and makes bans stick).
- **Vegas Room 18+** self-declared; no new escalation features (35.7d, 35.8) for under-18s.
- **New report reasons:** Bullying, Self-harm or suicide, Terrorism, Scam, This is me / someone I know (hides after 1 report).
- **Appeals**, published **target times** and **support signposting** (Childline, Samaritans, Beat, Report Remove, CEOP) in the terms (G3, G10, G15).

Expected effect once live: bullying High to Medium; gambling-style design Medium to Low for under-18s who answer honestly. Ratings below are not changed until then.

## Why it is late

Services already running had to complete their first children's risk assessment by **24 July 2025**, and Ofcom's Protection of Children Codes have applied since **25 July 2025**. thememes.net has been user-to-user and open to 13+ users since before 16 Nov 2026, with no assessment. This record is made on 28 Nov 2026. The fixes in section 5 are being routed as separate tasks.

## Method

This follows Ofcom's four steps: (1) understand the kinds of content harmful to children, (2) assess the risk of harm for each, with a level, (3) decide on and put in place measures, (4) report, review and update. It covers every kind of **primary priority content (PPC)** and **priority content (PC)** named in the Act, the **non-designated content (NDC)** Ofcom has identified (depression content, body stigma content), and design features that change the risk. Levels: **Low / Medium / High**, judged with today's controls. The age groups considered are 13–15 and 16–17 (allowed by our terms) and **under-13s** (not allowed, but nothing stops them).

**Evidence limits:** we have no age data (see the access assessment), and no database counts were taken for this record. Community-manager should add report and removal counts by category at the next review (gap G15).

The service's features and the controls we rely on are listed, with file paths, in `osa-illegal-content-risk-assessment.md` sections 3–4. They are not repeated here. Facts that matter most for children:

- **Anyone can post without an account**, including photos, GIFs and videos (anonymous session, `src/utils/serverWrites.js:43`).
- **Every image and every piece of text is machine-checked before it appears**, and checks fail closed (`supabase/functions/_shared/moderation.js`). Videos are always held for a human (`supabase/functions/publish-meme/index.ts:329`).
- **Children cannot be contacted privately.** There are no DMs or chat. Follow lists are private. Multiplayer rooms are invite-only, with a nickname but no chat.
- **The feed is the same for everyone.** The "hot" feed is ranked by popularity (`get_hot_feed`, `src/hooks/useFeed.js:1749`), not personalised, and only approved content enters it. It is still a content recommender system in Ofcom's sense.
- **Casino-style play-money games** (slots, roulette, blackjack, poker, bingo, coin pusher, horse racing) are on by default (`FEATURE_CASINO_GAMES`, `src/config/featureFlags.js:48`). MemeDollarz cannot be bought or cashed out (`src/utils/tokenEconomy.js`).

## Risk ratings

### Primary priority content (PPC)

Ofcom's codes say PPC must be prevented from reaching children. Where PPC risk is Medium or High, that normally means highly effective age assurance.

| Kind | Level | Reasoning | Gaps |
|---|---|---|---|
| **Pornography** | **Low** | Strict image thresholds (review ≥ 0.3, reject ≥ 0.7). Sexual text is checked. Videos are held. Links are blocked, so nobody can point children to porn sites. Residual risk: a free classifier can miss things, anonymous upload, no known-image hash matching. If reports or removals show porn getting through, this rises to Medium, and Medium would bring in the HEAA expectation. | G2 |
| **Suicide** (encouraging, promoting, instructions) | **Low** | Text and image self-harm checks, with strict intent and instructions thresholds. Dark "I want to die lol" humour is common in memes and mostly passes, which is acceptable. Encouragement is unlikely to pass. | G10 |
| **Self-harm** (same) | **Low** | Same controls. | G10 |
| **Eating disorders** (same) | **Low** | **No specific check.** OpenAI has no eating-disorder category, and the blocklist has no ED terms. Pro-ED content is rare in meme culture, but nothing would catch it except reports. | G10 |

### Priority content (PC)

| Kind | Level | Reasoning | Gaps |
|---|---|---|---|
| **Bullying** | **High** | This is the biggest children's risk on the site. A meme maker plus photo upload plus anonymous posting plus a **"School" category** plus a teenage audience makes it easy to turn a classmate's photo into a public meme. The harassment threshold is deliberately loose so roasts pass (review 0.85). There is no "bullying" report reason. "This is a photo of me" exists only on `/takedown`, which few children will find. Controls in place: 3-report auto-hide, personal info and doxxing blocked, strikes and suspensions. | G4, G3 |
| **Abuse and hate** (targeting protected characteristics) | **Medium** | Memes are a common way to spread hate. Text "hate" checks are strict. **Images: no hate or extremist symbol detection.** | G9 |
| **Violent content** (encouraging serious violence; graphic violence against people or animals) | **Low** | Image graphic-violence check (review ≥ 0.4) and text threat checks. "Cartoon gore" gets some leeway on purpose (`moderationConfig.js`). | none |
| **Harmful substances** (encouraging ingestion of harmful substances) | **Low** | Text `illicit` category not used. No image drug detection. | G18 |
| **Dangerous stunts and challenges** | **Low** | Memes can spread viral challenges. No specific control except reports. Links are blocked, so it cannot point to challenge videos elsewhere. | none (watch) |

### Non-designated content (NDC)

Ofcom has named two kinds. It has recommended moving both into priority content, so expect that change.

| Kind | Level | Reasoning | Gaps |
|---|---|---|---|
| **Body stigma** | **Medium** | Roast culture, loose harassment thresholds, and photo memes of real people make appearance-mocking content likely. No specific check. | G4, G10 |
| **Depression content** | **Low** | "Relatable" sad and dark memes are common. Content that glamorises it is unlikely to stand out. No specific check. | G10 |

No other kind of NDC was identified. If one is found, Ofcom must be told at nondesignatedcontent@ofcom.org.uk.

### Design features that change the risk for children

| Feature | Effect | Level | Gaps |
|---|---|---|---|
| **Gambling-style games** | Not gambling in law: no stake or prize of money or money's worth. **But** slots, roulette, poker and the rest copy gambling mechanics for a 13+ audience, including auto-spin up to 50, win celebrations, and planned "held breath" near-miss moments and Dream Mode that escalates with luck (`instructions.md` 35.7–35.8). This can make gambling seem normal and build the habit. Controls in place: a disclaimer shown everywhere, casino section placed last and never on the homepage (`featureFlags.js:40-52`), a 20-minute break notice (`src/components/VegasSlotMachine.jsx:2673`), the auto-spin cap, and multiplayer tables using separate free chips that are never MemeDollarz (`src/utils/multiplayer/roomCore.js:10`). | **Medium** | G6 |
| **Engagement loops** (streaks, XP, daily rewards, weekly leaderboards) | Compulsive-use pressure on children. No time limits except on slots. | Low | none (watch) |
| **Anonymous posting** | Makes bullying and harmful uploads cheaper and suspensions easier to dodge. | Raises bullying and PPC risk | G2 |
| **Popularity feed** | Spreads widely voted content to every visitor, children included. Only approved content enters, and reported items drop out within seconds (Realtime "hidden" broadcast). | Low | none |
| **AI captions and house agent** | AI text is moderated both on the way in and on the way out, the house account is labelled, and sensitive news topics, including "minors", are filtered (`houseAgentCore.js:69-79`). | Low | none |
| **Prank screens** | Fake system screens could scare younger children or be used to trick others. Low harm. | Low | none |

## Overall

thememes.net is **likely to be accessed by children** and their risk is mostly **Low**. The exceptions are **bullying (High)**, **abuse and hate (Medium)**, **body stigma (Medium)** and **gambling-style design (Medium)**. **PPC risk is Low** because every image and text is checked before it appears, links are blocked and there is no private contact. That depends on the free image classifier working, which is why G2 matters. On today's ratings, Ofcom's codes do not require site-wide highly effective age assurance. They do require the moderation, reporting, complaints and terms measures, and **those are not complete** (G3, G4, G15).

## Measures (Ofcom Protection of Children Codes: what applies to us)

| Measure (summary) | Status |
|---|---|
| Named person accountable for children's safety | **Yes.** Cormac Browne, owner. |
| Content moderation that acts swiftly on content harmful to children | **Yes** (automated checks, queue, auto-hide). Target times and cover set 28 Nov 2026 (`README.md`, G15). |
| Easy-to-use reporting and complaints, suitable for children | Reporting **yes**. New reasons and appeals **being built** (T-030); complaints route in terms section 8. |
| Terms that explain how children are protected, including proactive technology, in language children can understand | **Written** 28 Nov 2026 (terms sections 5–9), live after QA. |
| Supportive information for children (for example signposting when they report self-harm or bullying) | **Written** in the terms and on `/rules`, `/takedown`, `/contact` (Childline, Samaritans, Beat, Report Remove, CEOP, 999). Report sheet signposting for self-harm and bullying reports being built (tech-lead, G10). |
| Safer feeds: PPC filtered out of recommender feeds for children; PC given lower priority | **Partly.** Only approved content enters the feed. No extra down-ranking (not required at Low risk). |
| HEAA where PPC or PC risk is Medium or High | Not triggered for PPC. For bullying (High), Ofcom's codes focus on moderation, reporting and user controls rather than age checks. **Lawyer to confirm** (Q3). |

## Gaps (children's)

Ranked across all three assessments in `README.md`. The children's-specific items are below. G2, G3, G9, G15 and G18 are in the illegal content record.

| ID | Gap | Fix | Owner | Priority |
|---|---|---|---|---|
| G4 | **Bullying through photos of real people** | Add a "Bullying" reason and a "This is me / someone I know" reason to `ReportSheet.jsx`, with the second auto-hiding after 1 report. Reconsider the "School" category (rename it, or restrict it to template-only memes). Review the harassment threshold for memes that contain faces. | tech-lead, community-manager, design-director | **P1** (top children's fix) |
| G5 | **No age question at sign-up.** The 13+ rule cannot be applied, and under-13s cannot be handled (UK GDPR parental consent, ICO Children's Code). | At minimum, an age confirmation at account creation and before the first upload (self-declaration: not HEAA, but it applies the terms and gives a signal), with under-13 accounts refused. **Cormac decides** on anything stronger (D2). | design-director, tech-lead, Cormac | **P1** |
| G6 | **Gambling-style games open to 13+** | Pause new escalation features (35.7d "held breath", 35.8 Dream Mode) for under-18s until decided. Options: put the Vegas Room behind an 18+ confirmation, or behind HEAA, or switch it off for under-18s (needs G5), or retire it (`FEATURE_CASINO_GAMES = false`). **Cormac decides** (D3). Lawyer view first (Q4). | design-director, Cormac | **P1** |
| G10 | **No specific checks for eating-disorder, body-stigma or depression content** | Community-manager adds pro-ED and self-harm slang to `moderation_settings.extra_blocked_terms` from `/admin` (no code change). Add support signposting to the report sheet for self-harm and bullying reports (tech-lead and design-director). | community-manager, tech-lead | P2 |

## Sign-off

- Assessment made by legal-compliance, 28 Nov 2026.
- Updated for D-010 by legal-compliance, 28 Nov 2026.
- **Accountable person:** Cormac Browne, owner, 28 Nov 2026. Approved the fix plan and the safer option for Q1–Q5 (D-010, `ops/decisions.md`).
- **Review by:** when the under-16 ban regulations are published, or 1 Jun 2027, whichever is first.
- **Moderator cover and target times:** `README.md` ("Moderator cover and target times").

## Sources (checked 28 Nov 2026)

- Ofcom, Children's Risk Assessment Guidance and Children's Risk Profiles: https://ofcom.org.uk/siteassets/resources/documents/consultations/category-1-10-weeks/statement-protecting-children-from-harms-online/main-document/childrens-risk-assessment-guidance-and-childrens-risk-profiles.pdf
- Ofcom, Protection of children duties under the Online Safety Act: https://www.ofcom.org.uk/online-safety/protecting-children/protection-of-children-duties-under-the-online-safety-act
- Ofcom, Guidance on content harmful to children: https://ofcom.org.uk/siteassets/resources/documents/consultations/category-1-10-weeks/statement-protecting-children-from-harms-online/main-document/guidance-on-content-harmful-to-children.pdf
- Ofcom, Report on content harmful to children (NDC and proposed changes): https://www.ofcom.org.uk/online-safety/protecting-children/report-on-content-harmful-to-children
- Ofcom, Protecting children from harms online: summary of decisions: https://ofcom.org.uk/siteassets/resources/documents/consultations/category-1-10-weeks/statement-protecting-children-from-harms-online/main-document/a-summary-of-our-decisions.pdf
- Reed Smith, Ofcom updates children's codes and guidance: https://www.reedsmith.com/articles/uk-online-safety-act-ofcom-updates-childrens-codes-and-guidance/
- Gambling Act 2005 s.6 (gaming needs a prize of money or money's worth): https://www.legislation.gov.uk/ukpga/2005/19/section/6
