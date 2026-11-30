// Phase 33 task 33.11: Crawlable standalone page for /rules, /terms, /privacy, /takedown, /contact.
import { useState } from 'react';
import { LEGAL_PAGES, LEGAL_ROUTE_PATHS } from '../data/legalPages';
import { getSupabaseClient } from '../supabaseClient';
import { submitTakedownRequest } from '../utils/serverWrites';
import './LegalInfoPage.css';

// T-030 / D-010 (28 Nov 2026): Online Safety Act terms, owned by legal-compliance.
// Kept here (not in legalPages.js) so legal can update them without touching
// tech-lead's files. Procedures behind this copy: docs/compliance/.

// Old 13+ lines in legalPages.js, replaced at render until that file is updated.
const BULLET_REPLACEMENTS = {
  'THE MEMES.net is for people aged 13 and over, and everything posted is kept teen-safe.':
    'Anyone can browse. You must be 16 or over to make an account or post, and 18 or over for the Vegas Room. Everything posted is kept teen-safe.',
  'By creating memes, commenting, or playing here, you confirm you are at least 13 years old (or older if the law where you live requires it) and will follow the House Rules.':
    'By using THE MEMES.net you agree to these terms and the House Rules. You must be 16 or over to make an account or post (see section 5).'
};

const SUPPORT_SECTION = {
  heading: 'Need to talk to someone?',
  bullets: [
    'If you or someone else is in danger right now, call 999.',
    'Childline (under 19s): call 0800 1111 or chat online at childline.org.uk. Free and private.',
    'Under 18 and a nude image of you is online? Childline and the IWF can help get it taken down. Search "Report Remove" at childline.org.uk.',
    'Samaritans (any age, any time): call 116 123 for free, or visit samaritans.org.',
    'Beat (eating disorders): call 0808 801 0677 or visit beateatingdisorders.org.uk.',
    'Worried a child is being sexually abused or groomed online? Report it to CEOP at ceop.police.uk.'
  ]
};

const EXTRA_SECTIONS = {
  '/terms': [
    {
      heading: '5. Who Can Use THE MEMES.net',
      bullets: [
        'Anyone can browse memes and play the free games.',
        'You must be 16 or over to make an account, upload, comment or enter the Daily Caption Battle.',
        'You need an account to upload images, GIFs or videos. We ask your age when you sign up and before your first upload. Please answer honestly.',
        'If we believe an account belongs to someone under 16, we will close it and remove what it posted.',
        'The Vegas Room (casino-style games) is for people 18 and over only. You will be asked to confirm your age before you go in. It uses free pretend money: nothing can be bought, won or cashed out.'
      ]
    },
    {
      heading: '6. How We Keep You Safe',
      bullets: [
        'We use automated moderation. Every image, GIF and piece of text is checked by an automated tool (OpenAI’s moderation service) before it appears. If the tool is unsure, a person checks it. Videos are always checked by a person first. Public images delivered through Cloudflare may also be compared with lists of known child sexual abuse images; matches can be blocked and reported.',
        'Automated checks can get things wrong. If something of yours is removed by mistake, you can appeal (section 8).',
        'There are no private messages or chats. Links to other websites, phone numbers, home addresses and emails are blocked.',
        'We remove illegal content as soon as we know about it, including child sexual abuse material, terrorist content, hate, threats, harassment, scams and content that encourages suicide or self-harm.',
        'We report child sexual abuse material to the National Crime Agency, as UK law requires. If a child may be in danger, we call the police.',
        'Accounts run by or for terrorist or other banned (proscribed) organisations are removed.',
        'Breaking the rules earns strikes: a warning and removal, then a 7-day posting pause, then a permanent ban. The most serious harms, such as child abuse, terrorism or threats, can mean an instant permanent ban.'
      ]
    },
    {
      heading: '7. How To Report',
      bullets: [
        'Tap Report on any meme, comment, Daily Caption Battle entry or profile. You do not need an account.',
        'Choose a reason: Sexual content, Violence, Hate, Bullying, Self-harm or suicide, Terrorism, Scam, Involves a child, This is me / someone I know, Spam, Copyright or Other.',
        'A report that a post involves a child, or "This is me / someone I know", hides the post straight away until a moderator checks it. Three reports from different people hide any post.',
        'Someone posted your photo, your personal details or your work? You can also use the form on /takedown.'
      ]
    },
    {
      heading: '8. Complaints & Appeals',
      bullets: [
        'If we removed your post, or paused or banned your account, and you think we got it wrong, choose "Appeal a decision" on /takedown. Tell us which post or account and why. A person, not the automated tool, will look at it again.',
        'If we got it wrong, we put the post back and remove the strike.',
        'To complain about how we handled a report, how we apply these terms, or our age checks, choose "Other" on /takedown.'
      ]
    },
    {
      heading: '9. How Fast We Act (Our Targets)',
      bullets: [
        'Reports that a post involves a child: hidden at once, checked by a person within 24 hours.',
        '"This is me / someone I know", Self-harm or suicide and Terrorism reports: checked within 24 hours.',
        'All other reports and takedown requests: checked within 72 hours.',
        'Appeals and complaints: answered within 7 days.',
        'These are targets. If we miss one, tell us through "Other" on /takedown.'
      ]
    },
    SUPPORT_SECTION
  ],
  '/rules': [SUPPORT_SECTION],
  '/privacy': [
    {
      heading: 'Age Checks & Safety Reports',
      bullets: [
        'Age: when you sign up, before your first upload and before the Vegas Room, we ask you to confirm your age. We keep only your answer (16 or over, and 18 or over for the Vegas Room) and when you gave it, not your date of birth. Your Vegas Room answer is kept only in your browser. If you answer under 16 (or under 18 for the Vegas Room), your browser remembers that and the question is not asked again on that device. If you made a mistake, use "Other" on the takedown form and we will review it.',
        'Child sexual abuse material: UK law requires us to report it to the National Crime Agency. The report can include the file, the account and its details, the time it was posted, IP address and device records, and a fingerprint (hash) of the file. Once we report, UK law requires us to keep the reported material, and related account data, posts, files and connections from the two weeks before it was posted, for 1 year. If we act on a post that may involve child sexual abuse, we save the related account records. While we check a report that a post involves a child, we may pause deletion of the account. Reported material is kept in private storage with restricted access. Cloudflare may also report a matched image to NCMEC in the USA.',
        'If someone may be in danger, we may share the details we hold with the police.'
      ]
    }
  ],
  '/takedown': [
    {
      heading: 'Appeals',
      bullets: [
        'Think a moderator or the automated check got it wrong? Choose "Appeal a decision" below. A person will look at it again within 7 days.'
      ]
    },
    SUPPORT_SECTION
  ],
  '/contact': [SUPPORT_SECTION]
};

export default function LegalInfoPage({ pathname }) {
  const cleanPath = String(pathname || '/rules').replace(/\/+$/, '').toLowerCase() || '/rules';
  const page = LEGAL_PAGES[cleanPath] || LEGAL_PAGES['/rules'];
  const sections = [
    ...page.sections.map((sec) => ({
      ...sec,
      bullets: sec.bullets.map((line) => BULLET_REPLACEMENTS[line] || line)
    })),
    ...(EXTRA_SECTIONS[page.path] || [])
  ];

  const [kind, setKind] = useState('photo_of_me');
  const [targetUrl, setTargetUrl] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  const handleSubmitTakedown = async (e) => {
    e.preventDefault();
    setFormMsg('');
    if (!targetUrl.trim() || details.trim().length < 5) {
      setFormMsg('⚠️ Please enter the meme URL/ID and a brief explanation (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    const res = await submitTakedownRequest(getSupabaseClient(), {
      targetUrl,
      kind,
      requesterEmail,
      details
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormMsg(res.message);
      return;
    }
    setTargetUrl('');
    setDetails('');
    setFormMsg(
      res.memeId
        ? `✅ High-priority takedown logged (#${String(res.id).slice(0, 8)}). That post has also been escalated in the moderation queue.`
        : `✅ High-priority takedown logged (#${String(res.id).slice(0, 8)}) for moderator review.`
    );
  };

  return (
    <div className="tm-legal-page">
      <div className="tm-legal-shell">
        <header className="tm-legal-header">
          <a href="/" className="tm-legal-back">
            ← Back to Memes &amp; Arcade
          </a>
          <span className="tm-legal-draft" role="note">
            🗓️ {page.badge}
          </span>
        </header>

        <nav className="tm-legal-nav" aria-label="Safety and legal pages">
          {LEGAL_ROUTE_PATHS.map((routePath) => (
            <a
              key={routePath}
              href={routePath}
              className={`tm-legal-nav-link ${page.path === routePath ? 'is-active' : ''}`}
            >
              {LEGAL_PAGES[routePath].navLabel}
            </a>
          ))}
        </nav>

        <main className="tm-legal-card">
          <h1>{page.h1}</h1>
          <p className="tm-legal-sub">{page.subtitle}</p>

          {sections.map((sec) => (
            <section key={sec.heading} className="tm-legal-section">
              <h2>{sec.heading}</h2>
              <ul>
                {sec.bullets.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ))}

          {page.path === '/takedown' && (
            <section className="tm-legal-section" aria-label="Takedown request form">
              <h2>📝 Submit High-Priority Takedown</h2>
              <form className="tm-legal-form" onSubmit={handleSubmitTakedown}>
                <label>
                  <span>Request Type</span>
                  <select value={kind} onChange={(e) => setKind(e.target.value)} className="tm-legal-input">
                    <option value="photo_of_me">🙅 This is a picture of me / private photo</option>
                    <option value="copyright">©️ Copyright / DMCA infringement</option>
                    <option value="privacy">🔒 Personal info / doxxing removal</option>
                    <option value="appeal">↩️ Appeal a decision (removed post or account pause/ban)</option>
                    <option value="other">🛡️ Other urgent legal or safety request</option>
                  </select>
                </label>

                <label>
                  <span>Meme URL or ID (e.g. https://www.thememes.net/m/...)</span>
                  <input
                    type="text"
                    className="tm-legal-input"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://www.thememes.net/m/..."
                    maxLength={500}
                    required
                  />
                </label>

                <label>
                  <span>Contact Email (optional, for confirmation)</span>
                  <input
                    type="email"
                    className="tm-legal-input"
                    value={requesterEmail}
                    onChange={(e) => setRequesterEmail(e.target.value)}
                    placeholder="you@example.com"
                    maxLength={200}
                  />
                </label>

                <label>
                  <span>Details &amp; Ownership / Identity Note</span>
                  <textarea
                    className="tm-legal-input"
                    rows={4}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Explain what should be removed and why..."
                    maxLength={1000}
                    required
                  />
                </label>

                <button type="submit" className="tm-legal-submit" disabled={submitting}>
                  {submitting ? '⏳ Submitting High-Priority Report...' : '🚨 Submit High-Priority Takedown'}
                </button>

                {formMsg && (
                  <div className="tm-legal-form-msg" role="status" aria-live="polite">
                    {formMsg}
                  </div>
                )}
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
