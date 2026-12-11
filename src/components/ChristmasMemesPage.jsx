// T-048: /memes/christmas, the seasonal landing page. A light standalone page (like the Hall of
// Fame) so its URL and canonical stay /memes/christmas instead of collapsing into the home feed.
// It shows the same text, pictures and FAQ as the prerendered HTML, so Google sees one page.
import { CHRISTMAS_INTRO, CHRISTMAS_FAQ, christmasGalleryUpTo } from '../data/christmasGallery.js';
import './HallOfFamePage.css';

export default function ChristmasMemesPage() {
  const intro = CHRISTMAS_INTRO;
  const faq = CHRISTMAS_FAQ;
  const gallery = christmasGalleryUpTo(new Date().toISOString().slice(0, 10));

  return (
    <div className="tm-hof-page">
      <main className="tm-hof-shell">
        <div className="tm-hof-topbar">
          <a href="/" className="tm-hof-back">
            ← Back to Memes &amp; Arcade
          </a>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <a href="/" className="tm-hof-back">
              ⚔️ Today&apos;s Caption Battle
            </a>
            <a href="/cards/christmas" className="tm-hof-back">
              💌 Send a meme card
            </a>
            <a href="/meme-generator" className="tm-hof-back">
              ✏️ Make a Christmas meme
            </a>
            <a href="/hall-of-fame" className="tm-hof-back">
              👑 Hall of Fame
            </a>
          </div>
        </div>

        <header className="tm-hof-hero">
          <h1>🎄 Christmas Memes</h1>
          {intro.map((p) => (
            <p key={p.slice(0, 24)} style={{ marginBottom: '12px' }}>
              {p}
            </p>
          ))}
        </header>

        <h2 style={{ color: 'var(--tm-cyan)', margin: '8px 0 14px' }}>This year&apos;s advent battle pictures</h2>
        <div className="tm-hof-grid" data-testid="christmas-gallery">
          {gallery.map((g, i) => (
            <article key={g.src} className="tm-hof-card">
              <div className="tm-hof-media">
                <img
                  src={g.src}
                  alt={`${g.alt} (AI-generated image)`}
                  width={g.width}
                  height={g.height}
                  loading={i < 4 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </div>
              <div className="tm-hof-meta">
                <span>{g.caption}</span>
              </div>
            </article>
          ))}
        </div>
        <p className="tm-hof-ai-note">All pictures are original AI-generated images made for THE MEMES.net.</p>

        {faq.length > 0 && (
          <section style={{ marginTop: '28px' }}>
            <h2 style={{ color: 'var(--tm-cyan)', margin: '0 0 6px' }}>Christmas memes: questions</h2>
            {faq.map((f) => (
              <div key={f.q}>
                <h3 style={{ margin: '16px 0 6px' }}>{f.q}</h3>
                <p style={{ margin: 0, lineHeight: 1.6 }}>{f.a}</p>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
