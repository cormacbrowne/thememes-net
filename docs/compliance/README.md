# Compliance records

Written records for the UK Online Safety Act (OSA). They are kept so we can show Ofcom on request. Not legal advice.

## Index

| Document | What it is | Made | Owner | Next review |
|---|---|---|---|---|
| [osa-illegal-content-risk-assessment.md](osa-illegal-content-risk-assessment.md) | Risk of each kind of priority illegal content, with controls and gaps | 28 Nov 2026 | legal-compliance (with community-manager) | Under-16 ban regulations published, or 1 Jun 2027 |
| [osa-childrens-access-assessment.md](osa-childrens-access-assessment.md) | Can children access the site, and is the child user condition met? **Yes and yes.** | 28 Nov 2026 | legal-compliance | Under-16 ban regulations published, or 1 Jun 2027 |
| [osa-childrens-risk-assessment.md](osa-childrens-risk-assessment.md) | Risk of PPC, PC and NDC to children, plus design risks | 28 Nov 2026 | legal-compliance (with community-manager, design-director) | Under-16 ban regulations published, or 1 Jun 2027 |
| [csam-procedure.md](csam-procedure.md) | What to do about suspected CSAM or a child in danger: NCA, IWF, 999, time limits, what we keep (G1) | 28 Nov 2026 | legal-compliance (with community-manager) | Same, and after any incident |

**Accountable person for all of them:** Cormac Browne, owner. Signed off 28 Nov 2026 (D-010, `ops/decisions.md`).

## Decisions taken (D-010, 28 Nov 2026)

Cormac chose not to use a lawyer and to take the safer option each time. Recorded so Ofcom can see the reasoning.

- **D1** An account is needed to upload images and video (a). Tech-lead finds a free known-CSAM hash-matching option (b); anything paid comes back to Cormac.
- **D2** Self-declared age at sign-up and first upload. **Minimum age 16** for an account or for posting. Browsing stays open. No paid age assurance for now.
- **D3** Vegas Room behind an 18+ self-declaration. No new escalation features (35.7d, 35.8) for under-18s.

| Lawyer question | Safer option taken |
|---|---|
| **Q1** Under-16 social media ban | Treat the site as if it is in scope: minimum age 16 for accounts and posting now. Re-check the moment the regulations are published; if they need highly effective age assurance, it goes to Cormac (cost). |
| **Q2** CSAM reporting and evidence | The NCA reporting duty (s.66, SI 2026/268) **is in force since 7 Apr 2026**. Register on the NCA portal now, report every case, call 999 if a child is in danger, report to the IWF, keep the detected content and related data privately for 1 year from the report and the NCA reference for 5 years (SI 2026/268 reg. 8, D-015). See `csam-procedure.md`. |
| **Q3** Age assurance under the children's codes | Do more than the codes strictly expect: 16+ self-declaration, account needed to upload, report reasons for bullying and "this is me". Stronger age checks only if risk ratings rise to Medium for PPC. |
| **Q4** Play-money casino games | 18+ self-declaration, no new escalation features, still no purchase, prize or cash-out. Any change near real money still needs a lawyer first (standing rule). |
| **Q5** Are the records enough; tell Ofcom? | Fix the gaps first, sign the records, keep them ready to show Ofcom on request. We do not write to Ofcom unprompted, but we answer fully and honestly if asked, including that the records were late. |

All three records are **late**. Ofcom's deadlines for services already running were 16 Mar 2025 (illegal content), 16 Apr 2025 (children's access) and 24 Jul 2025 (children's risk). Each record says so and gives the catch-up plan.

## When to review

- **When the UK under-16 social media ban regulations are published**, or by **1 Jun 2027**, whichever comes first. After that, every 12 months at the latest.
- **Before** any significant change. That includes: ads or sponsorships; payments, purchases or prizes of real value; DMs, chat, voice or livestreaming; new UGC features (new upload types, public multiplayer matchmaking, groups); turning video auto-approval on; changes to the casino games or anything near real money; adding or removing age assurance; a new moderation provider.
- **When Ofcom changes** its Risk Profiles, Register of Risks or codes. Example: the June 2026 change for self-harm and cyberflashing.
- **After any serious incident** (for example a CSAM report or a bullying case that went viral).
- Community-manager adds report and removal counts by category at each review.

## Gaps, ranked

**The three most urgent fixes:**

Status 28 Nov 2026 (T-030): G1 procedure written (`csam-procedure.md`); G1 alert, G2, G3 mechanics, G4, G5, G6 being built by tech-lead; G3 terms and G15 targets written by legal-compliance. Mark each done only after QA.

1. **G1: Written child-sexual-abuse procedure plus an instant alert (P0).** Write who reports suspected CSAM to the IWF and the NCA (or the police if a child is in danger), how fast, and what is kept. Send moderators an immediate alert (not just the daily digest) for every `moderation_incidents` row and every "child" report. Confirm the digest webhook is set. *Owner:* legal-compliance and community-manager (procedure), tech-lead (alert), Cormac (webhook). *Cost:* free.
2. **G2: Image uploads cannot recognise CSAM, and anyone can upload without an account (P0).** OpenAI's image check does not score minors, and there is no known-CSAM hash matching. *Owner:* tech-lead (options and prices). **Cormac decides D1.**
3. **G3: Terms, complaints and appeals (P0).** Terms must explain how users and children are protected, that automated moderation is used, and how to complain and appeal. Add an appeal route for removals and suspensions. Add report reasons for bullying, self-harm, terrorism and scam. *Owner:* legal-compliance (wording, Cormac approves), tech-lead (form and reasons; the report reasons need a migration, so Cormac's OK), community-manager (response times). *Cost:* free.

**The rest:**

| Priority | ID | Gap | Owner |
|---|---|---|---|
| P1 | G4 | Bullying through photos of real people: add "Bullying" and "This is me / someone I know" report reasons (auto-hide after 1 report), rethink the "School" category | tech-lead, community-manager, design-director |
| P1 | G5 | No age question at sign-up or first upload; under-13s cannot be handled | design-director, tech-lead (D2 for anything stronger) |
| P1 | G6 | Gambling-style games open to 13+; pause new escalation features (35.7d, 35.8) for under-18s | design-director (D3) |
| P1 | G7 | Held videos sit in the public bucket before review | tech-lead |
| P1 | G8 | Turnstile keys and digest webhook not confirmed set (owner actions 5 and 6) | Cormac |
| P1 | G15 | No target times for reports; moderator cover not recorded; counts missing from the records | community-manager |
| P2 | G9 | No hate or extremist symbol detection in images (needs a paid provider) | tech-lead, Cormac |
| P2 | G10 | No checks for eating-disorder, body-stigma or depression content; no support signposting | community-manager, tech-lead |
| P2 | G11 | Removing a profile only clears the bio; an abusive username stays | tech-lead |
| P2 | G12 | Multiplayer nicknames unmoderated | tech-lead |
| P2 | G13 | No flashing-content check on GIFs and videos | community-manager, tech-lead |
| P2 | G14 | No user block or mute | community-manager |
| P2 | G16 | First date users could post not recorded | tech-lead |
| P2 | G18 | OpenAI `illicit` text category not used | tech-lead |

## Moderator cover and target times (G15)

**Who moderates:** Cormac Browne (owner), plus any account given the moderator role. Moderators must be 18 or over and have read `csam-procedure.md`. Community-manager keeps the list of moderator handles and start dates here:

| Moderator | Role | Since |
|---|---|---|
| Cormac Browne | Owner, accountable person, NCA reporter | 28 Nov 2026 |

**Cover:** the moderation queue is checked **at least once every 24 hours, every day**. Moderators get an immediate alert for every `moderation_incidents` row and every "Involves a child" report (G1 alert). If nobody can cover for more than 24 hours, Cormac switches uploads off (`PUBLIC_UPLOADS_ENABLED = false`) until cover is back.

**Target times** (also published in the terms, section 9):

| What | Target |
|---|---|
| "Involves a child" report or CSAM incident | Hidden at once (automatic); person checks within 1 hour of the alert in cover hours, 24 hours at most; NCA report within 24 hours (`csam-procedure.md`) |
| "This is me / someone I know", "Self-harm or suicide", "Terrorism" | Person checks within 24 hours |
| All other reports and takedown requests | Within 72 hours |
| Appeals and complaints | Answered within 7 days, by a person |

**Counts:** community-manager adds report, removal, appeal and incident counts by category, and how many targets were missed, at each review.

## Decisions for Cormac (now taken: see "Decisions taken" above)

- **D1: CSAM protection for uploads.** (a) Require a registered account (email or Google/Discord) to upload images and video, while anonymous users can still comment and vote. Free, adds sign-up friction, makes suspensions stick. **Recommended now.** (b) Add known-CSAM hash matching. Tech-lead to price it; may be free or paid. **Recommended as soon as an option is affordable.** (c) Do nothing: not recommended.
- **D2: Age assurance.** (a) Self-declared age at sign-up and first upload, refusing under-13s. Free, low friction. Not "highly effective", but it applies our own terms. **Recommended.** (b) Highly effective age assurance for the whole site (for example facial age estimation or ID checks). Costs money per check, adds heavy friction, and would mean dropping 13–17s. Not needed on today's ratings. (c) HEAA only for some features (see D3).
- **D3: Casino-style games and under-18s.** (a) Keep them for all ages, with no new escalation features for under-18s. (b) Put the Vegas Room behind an 18+ self-declaration (cheap, weak). (c) Put it behind HEAA (costs money). (d) Retire it with `FEATURE_CASINO_GAMES = false` (free; loses engagement). **Recommended: (b) now and no new escalation features, then decide (c) or (d) after the lawyer's view (Q4).**

## Questions for a lawyer (not asked: D-010; safer options above. Ask if the site starts making money or a serious incident happens)

- **Q1.** "Does a free meme site with a public popularity-ranked feed, comments, profiles and follows, aimed at 13+, fall within the planned UK under-16 social media ban (government response July 2026, regulations expected early 2027)? If it does, what age assurance would we need?"
- **Q2.** "When our system finds or is told about suspected CSAM, we delete the file at once and keep only hashes and metadata. Is that right under UK law? What must we report, to whom (IWF, NCA), and is the OSA section 66 duty to report CSEA to the NCA in force for us yet?"
- **Q3.** "Our children's risk assessment rates bullying High and pornography Low. Do Ofcom's Protection of Children Codes expect any age assurance from us in that position, or only moderation, reporting and terms measures?"
- **Q4.** "Free play-money casino games (no purchase, no cash-out, no prizes) are open to 13+ users. Is there any legal or regulatory risk (Gambling Act, OSA children's duties, ASA, ICO Children's Code), and should they be 18+ only?" (Also raised in `instructions.md` 35.11.)
- **Q5.** "Are these three assessments suitable and sufficient for a small service? Given they are late, should we tell Ofcom anything ourselves?"

## Sources

Each document lists its own sources, all checked on 28 Nov 2026. The main one is Ofcom's guide for services: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/illegal-content-duties-under-the-online-safety-act
- Ofcom, Duty to report CSEA content (in force 7 Apr 2026): https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/duty-to-report-child-sexual-exploitation-and-abuse-csea-content-know-the-rules-and-how-to-comply
