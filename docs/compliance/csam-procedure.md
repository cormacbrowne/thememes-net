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
- Cloudflare emails a CSAM Scanning Tool match (D-014, on since 30 November 2026). Emails are daily, so the match may be up to a day old. Our clock starts when the email arrives; check that inbox at least daily. Follow every step, even if Cloudflare has blocked the file or reported it to NCMEC: report to the NCA and say that a Cloudflare/NCMEC report may exist. Never tell the NCA we report to a foreign agency instead.
- A moderator sees suspected CSAM, grooming or sexual exploitation of a child while reviewing anything.
- Someone tells us through `/takedown` or any other route.

## What to do, in order

| Step | What | Who | Time limit |
|---|---|---|---|
| 1 | **Child in immediate danger?** (a live threat, a child who can be identified, a plan to meet, someone saying they are being hurt now). Call **999**. Do not wait for anything else. | Whoever sees it first | **At once** |
| 2 | **Hide it.** Make sure the post is hidden (auto-hide should already have done it). Do not open, download, screenshot, copy or forward the file. Look only as much as you must to decide. | Moderator | Within **1 hour** of the alert in cover hours, **24 hours** at most |
| 3 | **Secure and ban.** **Do NOT press remove** until the code fix (T-042) is live: it can delete the file for good, and the file must be kept (SI 2026/268 reg. 8). Keep the post hidden. Its direct file link may still work: tell Cormac at once. Within 1 hour of seeing the alert (24 hours at most) he blocks the exact file link with a Cloudflare rule, checks that the rule is active **without opening the link**, and has tech-lead block any old Supabase link too. If a link cannot be blocked, take the image domain (img.thememes.net) offline, not the file, and turn uploads off until it is fixed. Do not ask Cloudflare to lift its block and never tell Cloudflare the file is removed while we still hold it. Suspend the account, and do not let its data be deleted. | Moderator | Same time as step 2 |
| 4 | **Report to the NCA** on the CSEA-IRP with the details in "What we keep". If police were called at step 1, say so and give the incident number. If it is urgent and you are not yet registered, report to the police first (999 or 101), then register and file the full report. | Cormac (or a moderator he names) | Reg. 6(7): **immediately** if there is an immediate threat to a child's life or an immediate risk of serious harm; **as soon as reasonably practicable** for a risk of serious harm in the near future or possible urgent safeguarding; otherwise **without undue delay**. 24 hours from the alert is our outer limit, not an allowance. Answer NCA questions as soon as you can, within 7 days at most (reg. 7). |
| 5 | **Report to the IWF** at report.iwf.org.uk if the material may also be online elsewhere (a copy, a source site), so it can be hashed and removed there. Give the URL, never the file. | Cormac | Within **24 hours** |
| 6 | **Log it.** Add the NCA reference and IWF reference (if any) to the `moderation_incidents` row note. Close the incident only after step 4. | Cormac | Same day as step 4 |
| 7 | **Look for more.** Check the same account's other posts, and other posts with a matching perceptual hash. Repeat steps 2–6 for each one. | Moderator | Within **24 hours** |
| 8 | **Look after yourself.** This content is upsetting. Stop when you need to. Samaritans 116 123. | Everyone | |

Never: contact the person who posted it, tell them they have been reported to the NCA, or make or keep any copy (there is no private evidence store until T-042 is live; the file stays where it is, blocked). The NCA or police will ask us for anything else they need.

Grooming or sexual chat (text, no image): same steps. Record the text in the private incident row first (reg. 8), then remove it from public view, ban the account and report to the NCA. If you think a specific child is at risk, step 1 applies.

## What we keep

- **Kept for 1 year from the date the NCA report is sent (reg. 8), longer if the NCA asks:** the detected content; everything in the report; what we used to judge it; the user data reg. 8(2) lists for the 2 weeks before upload. With it: SHA-256 and perceptual hash, post ID, account ID, handle, upload time, hashed IP and any rate-limit record, how it was found, moderator actions with times, IWF reference.
- **Kept for 5 years from issue:** the NCA report reference number. Banned hashes stay on the list permanently.
- **Where:** private server-side storage only, once T-042 is live. Until then the file stays in place with every public link blocked. Never a public bucket, inbox, chat, screenshot or personal device. No preview; never opened unless the NCA or police ask. Delete securely at the end of the period.
- **Open:** code changes are in T-042. How to hold the material safely is still open (D-015).
- **Who can see it:** records: Cormac and moderators (RLS and the moderator role). The content: nobody, except Cormac for the NCA or police.

## Moderator cover

See `README.md` ("Moderator cover and target times"). In short: the queue is checked at least once every 24 hours, every day. If nobody can cover for more than 24 hours, Cormac switches uploads off (`PUBLIC_UPLOADS_ENABLED = false`) until cover is back.

## Sources (checked 30 Nov 2026)

- Online Safety Act 2023, s.66: https://www.legislation.gov.uk/ukpga/2023/50/section/66
- SI 2026/268, the CSEA Content Reporting Regulations 2026: https://www.legislation.gov.uk/uksi/2026/268/regulation/2/made and https://www.legislation.gov.uk/uksi/2026/268/regulation/8/made
- Ofcom, Duty to report CSEA content: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/duty-to-report-child-sexual-exploitation-and-abuse-csea-content-know-the-rules-and-how-to-comply
- NCA, How to register for the CSEA Industry Reporting Portal: https://www.nationalcrimeagency.gov.uk/who-we-are/publications/803-how-to-register-your-organisation-for-the-child-sexual-exploitation-and-abuse-industry-reporting-portal/file
- NCA, The Online Safety Act and the role of the NCA: https://www.nationalcrimeagency.gov.uk/who-we-are/publications/802-the-online-safety-act-and-the-role-of-the-nca/file
- IWF reporting: https://report.iwf.org.uk/
