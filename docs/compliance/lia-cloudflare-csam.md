# Legitimate interests note: Cloudflare CSAM Scanning Tool (30 Nov 2026)

**Status:** completed 30 Nov 2026, AI agent review, not legal advice. The tool was switched on 30 Nov 2026, before this note was completed (D-015). Approved by: ____ (Cormac), date ____. Passages about evidence storage describe T-042, which is not live yet.

- **Purpose:** find known child sexual abuse images on public pages, stop them being served and have them reported. This serves children, the public and the site.
- **Necessity:** our other automated image check does not recognise known child abuse images. The tool compares images delivered through Cloudflare, which already stores and delivers them. A match may be sent to NCMEC.
- **Less intrusive options:** user reports and human review only. They are kept, but they find less and find it later.
- **Impact on people:** only public images are compared. A match can lead to a block and a report to NCMEC in the USA and to the NCA. A false match could harm an innocent person.
- **Safeguards:** known-image matching only; a person handles every match; no automatic ban from a match; people can appeal our decisions through /takedown; the privacy policy and terms explain it; access is limited.
- **Balance:** protecting children is a compelling interest, and people posting publicly on a moderated site can expect such checks. On balance the check is justified.
- **Lawful basis:** UK GDPR Art 6(1)(f), legitimate interests, for the Cloudflare check and any NCMEC report. Our NCA report and the records reg. 8 requires: Art 6(1)(c), legal obligation. Preserving data before we decide whether to report: Art 6(1)(f), to stop evidence being lost; if cleared, deleted 30 days after closing (purge tool due within 30 days of T-042 going live).
- **Children:** some uploaders and people in images are under 18. That raises the weight of both protection and fairness: human review, no contact beyond what is needed, short decisions.
- **Criminal-offence data (Art 10):** DPA 2018 s.10(5) and Schedule 1 para 10 (preventing or detecting unlawful acts; asking consent would prejudice that), with para 36. No policy document is needed for disclosure to a competent authority (or preparing one), such as the NCA. NCMEC is not treated as one, so the policy below applies. Special category data, if any: Art 9(2)(g) with the same condition; stopping child sexual abuse is a substantial public interest.
- **Cloudflare and NCMEC:** Cloudflare is our processor for delivery and scanning. It reports with its own credentials but on our authorisation, so we treat the disclosure as partly ours. UK to Cloudflare: Cloudflare states it is certified under the UK Extension to the Data Privacy Framework. Onward to NCMEC: Art 49(1)(d), important reasons of public interest, recognised in the Online Safety Act s.66 and s.70 (which provide for reports to foreign agencies). Occasional, limited to matches.
- **Objections:** considered case by case; a person decides.
- **Not verified:** DPA 2018 s.10(5) and Sch 1 paras 38 and 41 in full; Cloudflare's controller role.
- **Review:** T-042 go-live or 14 Dec 2026, whichever is first.

## Appropriate policy document (DPA 2018 Sch 1 paras 38 to 41)

- **What:** suspected child sexual abuse matches, cases, snapshots and kept files. **Condition:** Sch 1 para 10.
- **Lawful, fair, transparent:** privacy policy and terms explain it; a person decides. **Purpose:** detecting, reporting and preserving only. **Minimum:** reg. 8 data, two-week window, no reporter identity, other files copied only after a report. **Accurate:** human review; mistakes closed with a reason. **Storage:** 1 year from the report, 5 years for the NCA reference; cleared cases 30 days after closing; open cases decided within 7 days. **Security:** private bucket, owner only, two-factor sign-in, no AI or moderator access. **Accountability:** Cormac Browne, owner.
- **Kept** until 6 months after this processing ends, reviewed yearly, given to the ICO on request.
