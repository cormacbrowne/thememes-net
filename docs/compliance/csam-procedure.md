# Child sexual abuse material (CSAM) and child-in-danger procedure

| | |
|---|---|
| **Gap** | G1 (P0), from `osa-illegal-content-risk-assessment.md` |
| **Made** | 28 Nov 2026, legal-compliance (AI agent), under D-010 (no lawyer, safer option every time) |
| **Who does it** | Cormac Browne (owner, accountable person) and every account with the moderator role. Nobody else. |
| **Accountable person** | Cormac Browne, owner, 28 Nov 2026 |
| **Review** | When the under-16 ban regulations are published, after any CSAM incident, or by 1 Jun 2027 at the latest |
| **Status** | In force. Not legal advice. |

## The law in one paragraph

Since **7 April 2026**, UK user-to-user services must report CSEA content they detect to the **National Crime Agency (NCA)** through its Industry Reporting Portal (CSEA-IRP). The duty is in section 66 of the Online Safety Act 2023, and the detail is in the Online Safety (CSEA Content Reporting by Regulated User-to-User Service Providers) Regulations 2026 (SI 2026/268). As a UK provider we must report **all** CSEA content we detect that has not already been reported. This answers lawyer question Q2: the duty **is** in force for us.

## Before anything happens (one-off, Cormac)

1. **Register thememes.net on the NCA CSEA-IRP now**, not during an incident. Use the NCA's registration guide (sources). Free. Record the date here: `applied: 28 Nov 2026 (reference number and contact details kept privately by Cormac, not in this public repo), organisation administrator and emergency contact: Cormac Browne; approved: ____`. (SI 2026/268 reg. 4(1) requires registration before the first report; reg. 4(6) requires the details to be kept up to date.)
2. Read the data-retention and report-content parts of SI 2026/268 once registered, and update section "What we keep" if they ask for more or for longer.
3. Confirm the moderator alert works: the immediate alert on every `moderation_incidents` row and every "child" report (tech-lead, G1), and the Discord webhook (owner action 6, G8).
4. Every moderator reads this page before getting the role. Moderators must be 18 or over.

## When it starts

Any one of these:
- A user reports a post with **"Involves a child"** (post hides at once).
- The automated check flags `sexual_minors` or a known-CSAM hash match (when G2(b) is live), creating a `moderation_incidents` row.
- A moderator sees suspected CSAM, grooming or sexual exploitation of a child while reviewing anything.
- Someone tells us through `/takedown` or any other route.

## What to do, in order

| Step | What | Who | Time limit |
|---|---|---|---|
| 1 | **Child in immediate danger?** (a live threat, a child who can be identified, a plan to meet, someone saying they are being hurt now). Call **999**. Do not wait for anything else. | Whoever sees it first | **At once** |
| 2 | **Hide it.** Make sure the post is hidden (auto-hide should already have done it). Do not open, download, screenshot, copy or forward the file. Look only as much as you must to decide. | Moderator | Within **1 hour** of the alert in cover hours, **24 hours** at most |
| 3 | **Remove and ban.** In `/admin/moderation` choose remove + suspend. The file is deleted, its exact and perceptual hashes go on the banned list, and the account is suspended. Escalate the suspension to permanent. | Moderator | Same time as step 2 |
| 4 | **Report to the NCA** on the CSEA-IRP with the details in "What we keep". If police were called at step 1, say so and give the incident number. If it is urgent and you are not yet registered, report to the police first (999 or 101), then register and file the full report. | Cormac (or a moderator he names) | **As soon as possible**, and no later than **24 hours** after step 2 (our own stricter target; SI 2026/268 reg. 6(7) sets the legal deadlines by urgency level) |
| 5 | **Report to the IWF** at report.iwf.org.uk if the material may also be online elsewhere (a copy, a source site), so it can be hashed and removed there. Give the URL, never the file. | Cormac | Within **24 hours** |
| 6 | **Log it.** Add the NCA reference and IWF reference (if any) to the `moderation_incidents` row note. Close the incident only after step 4. | Cormac | Same day as step 4 |
| 7 | **Look for more.** Check the same account's other posts, and other posts with a matching perceptual hash. Repeat steps 2–6 for each one. | Moderator | Within **24 hours** |
| 8 | **Look after yourself.** This content is upsetting. Stop when you need to. Samaritans 116 123. | Everyone | |

Never: contact the person who posted it, tell them they have been reported to the NCA, or keep copies "as evidence". The NCA or police will ask us for anything else they need.

Grooming or sexual chat (text, no image): same steps. No file to delete, but remove the text, ban the account and report to the NCA. If you think a specific child is at risk, step 1 applies.

## What we keep

- **Kept:** SHA-256 and perceptual hash of the file; post ID; account ID; handle; upload time; hashed IP and any rate-limit record; how it was found (report, automated, moderator); moderator actions with times; NCA and IWF references.
- **Not kept:** the image, GIF or video itself, in any bucket, inbox, chat, screenshot or device. The code deletes files from "child" reports and does not copy them to quarantine. That must stay true.
- **How long:** keep the incident record and metadata for **at least 1 year** after the report, and longer if SI 2026/268 or the NCA asks (check under "Before anything happens", step 2). The hashes stay on the banned list permanently.
- **Who can see it:** Cormac and moderators only (moderation tables are behind RLS and the moderator role).

## Moderator cover

See `README.md` ("Moderator cover and target times"). In short: the queue is checked at least once every 24 hours, every day. If nobody can cover for more than 24 hours, Cormac switches uploads off (`PUBLIC_UPLOADS_ENABLED = false`) until cover is back.

## Sources (checked 28 Nov 2026)

- Online Safety Act 2023, s.66: https://www.legislation.gov.uk/ukpga/2023/50/section/66
- SI 2026/268, the CSEA Content Reporting Regulations 2026: https://www.legislation.gov.uk/uksi/2026/268/regulation/2/made
- Ofcom, Duty to report CSEA content: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/duty-to-report-child-sexual-exploitation-and-abuse-csea-content-know-the-rules-and-how-to-comply
- NCA, How to register for the CSEA Industry Reporting Portal: https://www.nationalcrimeagency.gov.uk/who-we-are/publications/803-how-to-register-your-organisation-for-the-child-sexual-exploitation-and-abuse-industry-reporting-portal/file
- NCA, The Online Safety Act and the role of the NCA: https://www.nationalcrimeagency.gov.uk/who-we-are/publications/802-the-online-safety-act-and-the-role-of-the-nca/file
- IWF reporting: https://report.iwf.org.uk/
