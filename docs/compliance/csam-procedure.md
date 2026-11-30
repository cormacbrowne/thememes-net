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
| 3 | **Secure and ban.** If the post has no "Involves a child" report, file one first. If the post is not public (waiting for review, or auto-hidden for another reason), reporting it does not work: do not remove it; tell Cormac. He runs csea_open_case_for_meme (this also removes the post), then the preservation retry straight away (this moves the files), then suspends the account himself in SQL. Otherwise choose remove + suspend: the code moves the file to private evidence storage and opens a case. Do not open the file. If any preservation alert appears, tell Cormac at once: within 1 hour of seeing it (24 hours at most) he blocks the exact link in Cloudflare without opening it, has tech-lead block any Supabase link, and if it cannot be blocked takes img.thememes.net offline and turns uploads off. Never tell Cloudflare a file is removed while any copy is still on Cloudflare. Escalate the suspension to permanent. | Moderator | Same time as step 2 |
| 4 | **Report to the NCA** on the CSEA-IRP with the details in "What we keep". If police were called at step 1, say so and give the incident number. If it is urgent and you are not yet registered, report to the police first (999 or 101), then register and file the full report. | Cormac (or a moderator he names) | Reg. 6(7): **immediately** if there is an immediate threat to a child's life or an immediate risk of serious harm; **as soon as reasonably practicable** for a risk of serious harm in the near future or possible urgent safeguarding; otherwise **without undue delay**. 24 hours from the alert is our outer limit, not an allowance. Answer NCA questions as soon as you can, within 7 days at most (reg. 7). |
| 5 | **Report to the IWF** at report.iwf.org.uk if the material may also be online elsewhere (a copy, a source site), so it can be hashed and removed there. Give the URL, never the file. | Cormac | Within **24 hours** |
| 6 | **Log it.** Cormac runs csea_record_report (date sent, what was sent, NCA reference, date issued), then the preservation retry the same day. Not CSEA: csea_close_no_report with a reason. Every case is reported or closed within 7 days unless the police or NCA ask otherwise. | Cormac | Same day as step 4 |
| 7 | **Look for more.** Check the same account's other posts, and other posts with a matching perceptual hash. Repeat steps 2–6 for each one. Judge by what is already on screen; never browse kept files. | Moderator | Within **24 hours** |
| 8 | **Look after yourself.** This content is upsetting. Stop when you need to. Samaritans 116 123. | Everyone | |

Never: contact the person who posted it, tell them they have been reported to the NCA, or make or keep any copy outside the private evidence storage. The NCA or police will ask us for anything else they need.

Grooming or sexual chat (text, no image): same steps. Report it as "Involves a child", then remove it (the case saves the text), ban the account and report to the NCA. If you think a specific child is at risk, step 1 applies.

## Owner commands (Cormac only)

Run SQL in Supabase, SQL Editor. Never paste results into chat, AI tools or this repo.

**Open a case for a post that cannot be reported.** Returns the case ID:
`select public.csea_open_case_for_meme('POST-ID');`

**Preservation retry.** Sign in to thememes.net as the admin account, open the browser console (F12) and run the block below with the case ID. `ok: true`, `failed: 0` and `snapshot` `complete` or `kept` mean the case is safe. Before the NCA report, `user_files: pending` is normal; after it, `user_files` must be `complete`. Anything else: treat it as a preservation alert (step 3). It shows counts only, never content.

```js
const t = JSON.parse(localStorage.getItem('sb-otvvphmjojqyjaznjzyo-auth-token')).access_token;
const r = await fetch('https://otvvphmjojqyjaznjzyo.supabase.co/functions/v1/csea-evidence', { method: 'POST', headers: { Authorization: 'Bearer ' + t, apikey: 'sb_publishable_IcrXK6kDdGaWZo9rU0GFRg_ZxtaY-wB', 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'retry', caseId: 'CASE-ID' }) });
console.log(r.status, await r.json());
```

**Suspend for good:** `update public.profiles set suspended_until = '2100-01-01' where id = 'ACCOUNT-ID';`

**After the NCA report:** `select public.csea_record_report('CASE-ID', 'YYYY-MM-DD', '{"sent":"what was sent"}'::jsonb, 'NCA-REFERENCE', 'YYYY-MM-DD');` then the retry. **Not CSEA:** `select public.csea_close_no_report('CASE-ID', 'reason');`

## What we keep

- **Kept for 1 year from the date the NCA report is sent (reg. 8), longer if the NCA asks:** the detected content; everything in the report; what we used to judge it; the user data reg. 8(2) lists for the 2 weeks before upload. With it: SHA-256 and perceptual hash, post ID, account ID, handle, upload time, hashed IP, sign-in IP addresses and browser type, and any rate-limit record, how it was found, moderator actions with times, IWF reference.
- **Kept for 5 years from issue:** the NCA report reference number. Banned hashes stay on the list permanently.
- **Where:** private server-side storage only (the evidence bucket). If a copy failed, the original stays in place with every public link blocked until it is fixed. Never a public bucket, inbox, chat, screenshot or personal device. No preview; never opened unless the NCA or police ask. Delete securely at the end of the period.
- **Account deletion:** refused while a case or undecided child report is open. Cormac reviews each held request within 7 days and answers within 1 month of receiving it: what was deleted, what must be kept, and the right to complain to the ICO. He leaves out anything likely to prejudice a case (decided case by case, reason recorded). If a case is reported, he asks the NCA contact first; no reply from them does not extend the month.
- **Who can see it:** reports and moderation records: Cormac and moderators. Cases, snapshots and content: Cormac only, and the content only for the NCA or police. No AI agent or connected tool may read, list or query them.

## Moderator cover

See `README.md` ("Moderator cover and target times"). In short: the queue is checked at least once every 24 hours, every day. If nobody can cover for more than 24 hours, Cormac switches uploads off (`PUBLIC_UPLOADS_ENABLED = false`) until cover is back.

## Sources (checked 30 Nov 2026)

- Online Safety Act 2023, s.66: https://www.legislation.gov.uk/ukpga/2023/50/section/66
- SI 2026/268, the CSEA Content Reporting Regulations 2026: https://www.legislation.gov.uk/uksi/2026/268/regulation/2/made and https://www.legislation.gov.uk/uksi/2026/268/regulation/8/made
- Ofcom, Duty to report CSEA content: https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/duty-to-report-child-sexual-exploitation-and-abuse-csea-content-know-the-rules-and-how-to-comply
- NCA, How to register for the CSEA Industry Reporting Portal: https://www.nationalcrimeagency.gov.uk/who-we-are/publications/803-how-to-register-your-organisation-for-the-child-sexual-exploitation-and-abuse-industry-reporting-portal/file
- NCA, The Online Safety Act and the role of the NCA: https://www.nationalcrimeagency.gov.uk/who-we-are/publications/802-the-online-safety-act-and-the-role-of-the-nca/file
- IWF reporting: https://report.iwf.org.uk/
