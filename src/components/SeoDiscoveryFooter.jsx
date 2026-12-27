import { useState } from 'react';
import { sfx } from '../utils/soundEngine';
import { trackShareClicked } from '../utils/analytics';
import { VISIBLE_ARCADE_GAMES as ARCADE_GAMES_CATALOG } from '../data/arcadeGamesCatalog';
import { FEATURE_CASINO_GAMES, CASINO_DISCLAIMER } from '../config/featureFlags';
import NeonSign from './NeonSign';
import SocialLinksBar from './SocialLinksBar';
import { SITE_URL, ensureShareUrlInText, nativeSharePayload } from '../utils/shareText.js';
import { SEO_ROUTE_FAQ } from '../data/routeFaq.js';

export default function SeoDiscoveryFooter({
  onSelectCategory,
  onOpenBlankStudio,
  onOpenTemplates,
  onOpenSoundboard,
  onOpenPrankDisguise,
  onSelectViewMode,
  onOpenRewards,
  onOpenInstallModal,
  canonicalPath
}) {
  // T-049: the page's own FAQ (same text as the prerendered HTML), so it stays visible after load.
  const routeFaq = SEO_ROUTE_FAQ[canonicalPath] || [];
  const [sharedSite, setSharedSite] = useState(false);

  const handleShareSite = async () => {
    const shareUrl = `${SITE_URL}/?ref=footer`;
    const shareText =
      '🔥 Check out THE MEMES.net — Community Meme Feed, Meme Generator, Soundboard & Retro Arcade Games!';
    const shareMessage = ensureShareUrlInText(shareText, shareUrl);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(
          nativeSharePayload({
            title: 'THE MEMES.net — Meme Generator, Soundboard & Retro Arcade Games',
            text: shareText,
            url: shareUrl
          })
        );
        trackShareClicked(null, 'site_footer');
        sfx.playPop(2);
        setSharedSite(true);
        setTimeout(() => setSharedSite(false), 2600);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      if (typeof navigator === 'undefined' || typeof navigator.clipboard?.writeText !== 'function') {
        return;
      }
      await navigator.clipboard.writeText(shareMessage);
      trackShareClicked(null, 'site_footer');
      sfx.playPop(2);
      setSharedSite(true);
      setTimeout(() => setSharedSite(false), 2600);
    } catch {
      // clipboard unavailable or denied
    }
  };

  const handleSpaLinkClick = (e, fn) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (fn) fn();
  };

  return (
    <footer className="tm-seo-footer">
      <div className="tm-seo-footer-inner">
        {/* Viral Share & Add-to-iPhone-Home-Screen Banner */}
        <div className="tm-seo-viral-strip">
          <div>
            <strong style={{ color: 'var(--tm-amber)', fontSize: '14px' }}>
              📲 Make THE MEMES.net an iPhone or Mobile App!
            </strong>
            <div style={{ fontSize: '12px', color: 'var(--tm-text-soft)', marginTop: '2px' }}>
              Tap <strong>Share (⬆️) → Add to Home Screen</strong> in iPhone Safari for full-screen 80s neon icon &amp; app mode!
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {onOpenInstallModal && (
              <button
                type="button"
                className="tm-btn"
                style={{ borderColor: 'rgba(0, 245, 255, 0.5)', color: '#7df9ff' }}
                onClick={onOpenInstallModal}
              >
                📱 iPhone App Guide
              </button>
            )}
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              onClick={handleShareSite}
            >
              {sharedSite ? '✅ Site Link Copied!' : '🚀 Share THE MEMES.net'}
            </button>
          </div>
        </div>

        <div className="tm-seo-grid">
          <div>
            <div style={{ display: 'inline-block', marginBottom: '10px' }}>
              <NeonSign size="nav" powerOn={false} />
            </div>
            <p style={{ fontSize: '13px', color: 'var(--tm-text-dim)', lineHeight: 1.55, margin: 0 }}>
              <strong>THE MEMES.net</strong> is a simple Image &amp; GIF meme maker (upload media, add
              classic Top &amp; Bottom text, export &amp; share with <code>www.thememes.net</code>),
              community meme feed, 16-pad Vine Boom Soundboard, and retro Cyber-Arcade.
            </p>
          </div>

          <div>
            <h3 className="tm-seo-heading">🔥 Meme Categories &amp; Tools</h3>
            <div className="tm-seo-links">
              <a
                href="/memes/dank"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectCategory('dank'))}
              >
                #Dank Memes &amp; Chaos
              </a>
              <a
                href="/memes/gaming"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectCategory('gaming'))}
              >
                #Gaming &amp; Esports Memes
              </a>
              <a
                href="/memes/programming"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectCategory('tech'))}
              >
                #Programming, Coding &amp; Tech Memes
              </a>
              <a
                href="/memes/relatable"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectCategory('relatable'))}
              >
                #Relatable 3AM &amp; Work Memes
              </a>
              <a
                href="/memes/wholesome"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectCategory('wholesome'))}
              >
                #Wholesome &amp; Feel-Good Memes
              </a>
            </div>
            <h3 className="tm-seo-heading">🛠️ Tools</h3>
            <div className="tm-seo-links">
              <a
                href="/gif-meme-maker"
                className="tm-seo-link"
              >
                🎞️ Free GIF Meme Maker
              </a>
              <a
                href="/reels"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('reels'))}
              >
                🎬 Meme Reels (Fullscreen Feed)
              </a>
              <a
                href="/templates"
                className="tm-seo-link"
                onClick={(e) => (onOpenTemplates ? handleSpaLinkClick(e, onOpenTemplates) : undefined)}
              >
                🖼️ Meme Templates
              </a>
              <a
                href="/meme-generator"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, onOpenBlankStudio)}
              >
                🎨 Online Meme Generator
              </a>
              <a
                href="/meme-soundboard"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, onOpenSoundboard)}
              >
                🎹 Vine Boom &amp; 16-Pad Soundboard
              </a>
            </div>
          </div>

          <div>
            <h3 className="tm-seo-heading">🕹️ Arcade &amp; Skill Games (A–Z)</h3>
            <div className="tm-seo-links">
              <a
                href="/games"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('lobby'))}
              >
                🕹️ Cyber-Arcade Lobby (All {ARCADE_GAMES_CATALOG.length} Games)
              </a>
              <a
                href="/games/1000-card-game"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('thousand'))}
              >
                🃏 1000 (Tysiąc) Card Game
              </a>
              <a
                href="/games/brick-blaster"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('blaster'))}
              >
                🧱 Brick Blaster
              </a>
              <a
                href="/games/ghost-lap"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('ghostlap'))}
              >
                👻 Ghost Lap
              </a>
              <a
                href="/games/grid-riders"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('riders'))}
              >
                🏍️ Grid Riders (1P &amp; 2P)
              </a>
              <a
                href="/games/meme-crossing"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('crossing'))}
              >
                🤖 Meme Crossing
              </a>
              <a
                href="/games/meme-defense"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('defense'))}
              >
                🛡️ Meme Defense
              </a>
              <a
                href="/games/meme-invaders"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('invaders'))}
              >
                👾 Meme Invaders &apos;86
              </a>
              <a
                href="/games/dyno-duel"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('dyno'))}
              >
                🏎️ Neon Dyno Duel
              </a>
              <a
                href="/games/meme-crush"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('crush'))}
              >
                🍬 Neon Meme Match (Match-3)
              </a>
              <a
                href="/games/pinball"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('pinball'))}
              >
                🛸 Neon Pinball &apos;86 (5 Tables)
              </a>
              <a
                href="/games/neon-serpent"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('serpent'))}
              >
                🐍 Neon Serpent
              </a>
              <a
                href="/games/neon-stack-drop"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('stackdrop'))}
              >
                🧱 Neon Stack Drop
              </a>
              <a
                href="/games/neon-wreckers"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('wreckers'))}
              >
                💥 Neon Wreckers &apos;86 (3D Combat)
              </a>
              <a
                href="/games/snowball-knockdown"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('snowball'))}
              >
                ❄️ Snowball Knockdown 3D
              </a>
              <a
                href="/games/sunset-sprint"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('sunset'))}
              >
                🌅 Sunset Sprint
              </a>
              <a
                href="/games/vector-void"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('void'))}
              >
                🛸 Vector Void
              </a>
            </div>
          </div>

          <div>
            <h3 className="tm-seo-heading">🎯 Daily &amp; Party Meme Games (A–Z)</h3>
            <div className="tm-seo-links">
              <a
                href="/games/meme-battle-arena"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('battle'))}
              >
                ⚔️ 1v1 Meme Battle Arena
              </a>
              <a
                href="/games/forehead-flash"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('forehead'))}
              >
                🤳 Forehead Flash
              </a>
              <a
                href="/games/guess-the-meme"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('guess'))}
              >
                🧠 Guess The Meme Daily
              </a>
              <a
                href="/games/higher-or-lower"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('hilow'))}
              >
                ⬆️ Higher or Lower
              </a>
              <a
                href="/games/meme-stock-market"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('stocks'))}
              >
                📈 MEMEDAQ &apos;86 Stock Market
              </a>
              <a
                href="/games/speed-swipe"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('swipe'))}
              >
                ⚡ Meme Speed Swipe
              </a>
            </div>
            <h3 className="tm-seo-heading">😈 Prank &amp; Boss Screens (A–Z)</h3>
            <div className="tm-seo-links">
              <a
                href="/prank-screens"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('pranks'))}
              >
                😈 All Fake Prank Screens
              </a>
              <a
                href="/fake-ai-workspace-boss-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('ai'))}
              >
                🤖 Fake AI Workspace
              </a>
              <a
                href="/fake-blue-screen-prank"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('bsod'))}
              >
                💀 Fake Blue Screen (BSOD)
              </a>
              <a
                href="/fake-cracked-ipad-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('crackpad'))}
              >
                📲 Fake Cracked iPad
              </a>
              <a
                href="/fake-cracked-iphone-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('crackphone'))}
              >
                📱 Fake Cracked iPhone
              </a>
              <a
                href="/fake-excel-boss-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('excel'))}
              >
                📊 Fake Excel Boss Screen
              </a>
              <a
                href="/fake-hacker-terminal-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('terminal'))}
              >
                💻 Fake Hacker Terminal
              </a>
              <a
                href="/fake-teams-zoom-call-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('zoom'))}
              >
                📹 Fake Teams &amp; Zoom Call &amp; Screenshot
              </a>
              <a
                href="/fake-windows-update-screen"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('update'))}
              >
                🔄 Fake Windows Update
              </a>
              <a
                href="/fake-secret-santa-prank"
                className="tm-seo-link"
                onClick={(e) => handleSpaLinkClick(e, () => onOpenPrankDisguise?.('secretsanta'))}
              >
                🎅 Office Secret Santa Prank
              </a>
              <button type="button" className="tm-seo-link" onClick={onOpenRewards}>
                🏆 Fair Token Vault &amp; Daily Quests
              </button>
            </div>
          </div>

          {/* Plan 1.6: casino games sit apart, last, and only while FEATURE_CASINO_GAMES is on. */}
          {FEATURE_CASINO_GAMES && (
            <div>
              <h3 className="tm-seo-heading">🎲 Retro Casino (just for fun, no real money)</h3>
              <p className="tm-seo-desc">{CASINO_DISCLAIMER}</p>
              <div className="tm-seo-links">
                <a
                  href="/games/magic-8-ball"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('eightball'))}
                >
                  🎱 80s Neon Oracle Ball
                </a>
                <a
                  href="/games/blackjack"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('blackjack'))}
                >
                  🃏 Neon 21&apos;s Blackjack
                </a>
                <a
                  href="/games/neon-bingo"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('bingo'))}
                >
                  🎱 Neon Bingo &apos;86
                </a>
                <a
                  href="/games/coin-pusher"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('pusher'))}
                >
                  🎰 Neon Coin Dozer &apos;86
                </a>
                <a
                  href="/games/horse-racing"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('derby'))}
                >
                  🏇 Neon Derby &apos;86 Horse Racing
                </a>
                <a
                  href="/games/poker"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('poker'))}
                >
                  🟡 Neon Hold&apos;em &apos;86 Texas Poker
                </a>
                <a
                  href="/games/slots"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('slots'))}
                >
                  🎰 Neon Slots &apos;86 (Just for Fun)
                </a>
                <a
                  href="/games/roulette"
                  className="tm-seo-link"
                  onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('roulette'))}
                >
                  🎡 Neon Strike Roulette &apos;86
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Crawlable FAQ Accordion for Google Rich Snippets */}
        <div className="tm-seo-faq">
          <h3 className="tm-seo-heading" style={{ marginBottom: '10px' }}>
            ❓ Frequently asked questions
          </h3>
          <div className="tm-seo-faq-grid">
            {routeFaq.map((f) => (
              <details key={f.q} className="tm-faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
            <details className="tm-faq-item">
              <summary>How do I make a meme on THE MEMES.net?</summary>
              <p>
                Open the <a href="/meme-generator" onClick={(e) => handleSpaLinkClick(e, onOpenBlankStudio)} style={{ color: 'var(--tm-cyan)' }}>Meme Generator</a> to launch
                the HTML5 Meme Forge 3.0 studio. Pick a meme template, paste from clipboard (Ctrl+V),
                add bold custom captions, custom stickers, and animated GIF exports, and download or publish your meme (downloads carry a small thememes.net logo).
              </p>
            </details>
            <details className="tm-faq-item">
              <summary>Is there real money in the Coin Pusher, Slots, Blackjack or Roulette games?</summary>
              <p>
                No. Every arcade game on THE MEMES.net runs on Practice Chips and Meme Tokens you earn on the
                site: no real-money deposits, betting or cashouts. Play{' '}
                <a href="/games/coin-pusher" onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('pusher'))} style={{ color: 'var(--tm-cyan)' }}>Coin Dozer</a>,{' '}
                <a href="/games/pinball" onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('pinball'))} style={{ color: 'var(--tm-cyan)' }}>Pinball</a>, or{' '}
                <a href="/games/meme-crush" onClick={(e) => handleSpaLinkClick(e, () => onSelectViewMode('crush'))} style={{ color: 'var(--tm-cyan)' }}>Neon Meme Match</a> right in your browser.
              </p>
            </details>
          </div>
        </div>

        <SocialLinksBar variant="footer" />

        <div className="tm-seo-copyright">
          <span>© 2026 THE MEMES.net // Community Memes &amp; 80s Cyber-Arcade</span>
          <span>💵 MemeDollarz (M$) &amp; MemeCentz (¢) are pretend tokens, just for fun — cannot be bought, transferred or cashed out.</span>
          <span style={{ display: 'inline-flex', gap: '10px', flexWrap: 'wrap' }}>
            <a href="/hall-of-fame" style={{ color: 'var(--tm-amber)', textDecoration: 'none' }}>👑 Hall of Fame</a>
            <a href="/year-in-memes" style={{ color: '#fde047', textDecoration: 'none' }}>✨ Year in Memes</a>
            <a href="/rules" style={{ color: '#7df9ff', textDecoration: 'none' }}>📜 House Rules</a>
            <a href="/terms" style={{ color: 'var(--tm-text-dim)', textDecoration: 'none' }}>⚖️ Terms</a>
            <a href="/privacy" style={{ color: 'var(--tm-text-dim)', textDecoration: 'none' }}>🔐 Privacy</a>
            <a href="/takedown" style={{ color: '#fda4af', textDecoration: 'none' }}>🚩 Takedown</a>
            <a href="/contact" style={{ color: 'var(--tm-text-dim)', textDecoration: 'none' }}>✉️ Contact</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
