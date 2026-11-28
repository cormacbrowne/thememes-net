# Online Safety Act: Children's Access Assessment

| | |
|---|---|
| **Service** | thememes.net (user-to-user) |
| **Record made** | 28 November 2026 |
| **Made by** | legal-compliance (AI agent), from the code |
| **Accountable person** | Cormac Browne, owner. Signed off 28 Nov 2026 |
| **Next review** | When the UK under-16 social media ban regulations are published, or by **1 June 2027**, whichever is first (Ofcom: at least every 12 months). Sooner if we add highly effective age assurance |
| **Status** | Version 1.1 (28 Nov 2026, D-010). **Late** (see below). Not legal advice. |

**D-010 update (28 Nov 2026).** The minimum age is now **16** for accounts and posting (self-declared at sign-up and first upload), the Vegas Room is **18+** self-declared, and an account is needed to upload. Browsing stays open to all. **This does not change the result.** Self-declaration is not highly effective age assurance, browsing needs no check, and 16–17 year olds are still allowed, so children can still access the service and the child user condition is still met. Q1 (under-16 ban) was answered by taking the safer option: act as if we are in scope, with 16+ now. The age data at stage 2(a) will now exist as a yes/no answer; it is self-declared and not a measure of how many children browse.

## Result in one line

**Children can access thememes.net, and the child user condition is met. The service is "likely to be accessed by children", so the children's risk assessment and children's safety duties apply** (see `osa-childrens-risk-assessment.md`).

## Why it is late

Services already running had to finish this by **16 April 2025**. New services must do it when they come into scope (Ofcom allows three months). thememes.net has been user-to-user since before 16 Nov 2026 and no assessment was made. It is made now, on 28 Nov 2026.

## Stage 1: Is it possible for children to access the service?

Ofcom's rule: a service can say "no" only if it uses **highly effective age assurance** (HEAA) that stops children getting in. Self-declaration is not highly effective.

What the code shows:

- **No age gate or age check of any kind.** Searched `src/`: there is no date-of-birth field, no "I am 13+" or "I am 18+" tick box, and no age-estimation provider. `src/components/AuthModal.jsx` asks for an email or Google/Discord sign-in only.
- **No account is needed to browse, play, post, comment or report.** An anonymous session is created automatically (`src/utils/serverWrites.js:43`).
- The only age rule is in the terms: "By creating memes, commenting, or playing here, you confirm you are at least 13" (`src/data/legalPages.js:54`). Nobody is asked to confirm it.

**Answer: Yes.** Children can normally access the service. Go to stage 2.

## Stage 2: Is the child user condition met?

The condition is met if **either** (a) the service has a significant number of UK child users, **or** (b) it is of a kind likely to attract a significant number of children. Ofcom says a relatively small number or share can be "significant".

### (a) Significant number of child users?

**We cannot measure it.** We collect no age data:
- Pulse (`supabase/migrations/20261116000001_35_1_pulse.sql`, `src/lib/analytics.ts`) stores page, device type, referrer and a daily-changing visitor code. No age or demographics.
- Umami and Vercel Analytics are cookieless aggregate counts with no age data.
- Accounts store an email, provider ID and handle. No date of birth.

Not knowing is not evidence that there are no children. Ofcom expects providers without age data to rely on (b) and indirect evidence.

### (b) Is it of a kind likely to attract a significant number of children?

**Yes, clearly.** Evidence from the service itself:

| Indicator | Evidence |
|---|---|
| We **allow** 13–17 year olds on purpose | Terms set the minimum age at 13 (`src/data/legalPages.js:21,54`). House Rules say content is kept "teen-safe". |
| We **expect** teenagers | The AI caption prompt says the site is "used by teenagers and adults" (`supabase/functions/_shared/aiCaptionCore.js:30`). |
| Content children seek out | Memes, GIFs, a meme maker, a **"School" meme category** (`src/data/memeCategories.js:19`), meme templates with school and kids jokes (`src/data/memeTemplates.js`). |
| Games | 20+ free browser games: arcade cabinets, card games, casino-style games, multiplayer rooms by invite link (`src/data/arcadeGamesCatalog.js`, `src/components/multiplayer/`). |
| Prank screens | Fake update, blue screen and cracked-phone screens (`src/data/seoRouteCopy.js`), which are popular with school-age users. |
| Design | Bright 80s arcade look, emoji, mascots, pets, streaks, XP and daily rewards. |
| Discovery | Free, no sign-up, shared through social links (`?ref=share`), indexed in search for "meme generator", "fake blue screen prank" and similar. |
| Under-13s | Nothing stops them. The same appeal applies to 10–12 year olds. |

**Answer: Yes.** The child user condition is met under criterion (b), whatever the actual numbers are.

## Conclusion

thememes.net is **likely to be accessed by children**. That means:
1. A **children's risk assessment** is needed (done the same day: `osa-childrens-risk-assessment.md`).
2. The **protection of children duties** and Ofcom's Protection of Children Codes apply (in force since 25 July 2025).
3. This assessment must be repeated at least every 12 months, and redone if we bring in highly effective age assurance for the whole site (unlikely: see the decision on age assurance in `README.md`).

### What would change this answer

Only HEAA across the whole service, so that under-18s cannot get in, would make the stage 1 answer "no". That would mean dropping the 13+ audience and would add cost and friction to every visit. It is not recommended at this stage, but it is a decision for Cormac (`README.md`, decision D2).

### Related laws to keep in view (not part of this assessment)

- **UK under-16 social media ban.** The government announced on 15 June 2026 that it will ban social media services for under-16s, with regulations expected to take effect in early 2027. The planned scope is user-to-user platforms whose primary purpose is social interaction, where users post material, with algorithmic feeds. Games are said to be covered by separate feature restrictions instead. **Whether thememes.net (meme feed, comments, profiles, follows) falls inside that definition is a question for a lawyer once the draft regulations are published.** See `README.md`, lawyer question Q1.
- **ICO Age Appropriate Design Code (Children's Code)** and the UK GDPR rule that under-13s need parental consent for online services. With no age question at sign-up, we cannot apply either. Gap G5. *D-010:* with a 16+ minimum for accounts, the UK GDPR under-13 parental-consent rule should no longer apply to account data, provided under-16 answers are refused. The Children's Code still applies to 16–17s and to anyone browsing.

## Sign-off

- Assessment made by legal-compliance, 28 Nov 2026; updated for D-010 the same day.
- **Accountable person:** Cormac Browne, owner, 28 Nov 2026 (D-010, `ops/decisions.md`).
- **Review by:** when the under-16 ban regulations are published, or 1 Jun 2027, whichever is first.

## Sources (checked 28 Nov 2026)

- Ofcom, Children's access assessment duties (quick guide): https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/childrens-access-assessment-duties-under-the-online-safety-act
- Ofcom, Children's access assessment tool: https://www.ofcom.org.uk/os-toolkit/child-access-assessment/childrens-access-assessment-tool
- Ofcom, Statement: Age Assurance and Children's Access: https://www.ofcom.org.uk/online-safety/protecting-children/statement-age-assurance-and-childrens-access
- Ofcom, Guidance on highly effective age assurance: https://www.ofcom.org.uk/siteassets/resources/documents/consultations/category-1-10-weeks/statement-age-assurance-and-childrens-access/guidance-on-highly-effective-age-assurance-and-other-part-5-duties.pdf
- Ofcom, Age assurance duties: https://www.ofcom.org.uk/online-safety/protecting-children/age-assurance
- GOV.UK, Growing up in the online world: government response (July 2026): https://www.gov.uk/government/consultations/growing-up-in-the-online-world-a-national-consultation/outcome/growing-up-in-the-online-world-government-response-july-2026
- GOV.UK, Social media to be banned for under 16s (15 June 2026): https://www.gov.uk/government/news/social-media-to-be-banned-for-under-16s-in-landmark-government-move-to-givekids-their-childhood-back
- CMS, The UK social media ban for children: scope and outstanding questions: https://cms.law/en/gbr/legal-updates/the-uk-social-media-ban-for-children-scope-implementation-and-outstanding-questions
