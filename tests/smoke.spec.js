import { test, expect } from './storageStub.js';
import { stampArcadeCartridgeFooter } from '../src/utils/canvasMutator.js';

const VIEWPORTS = [
  { name: 'iphone-390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'ipad-768x1024', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: 'desktop-1280x800', width: 1280, height: 800, isMobile: false, hasTouch: false }
];

const GAME_ROUTES = [
  {
    name: 'Arcade Lobby',
    path: '/games',
    verify: async (page) => {
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible();
      await expect(page.getByText(/Neon Strike Roulette/i).first()).toBeVisible();
    }
  },
  {
    name: 'Neon Strike Roulette',
    path: '/games/roulette',
    verify: async (page) => {
      const redBtn = page.getByRole('button', { name: /RED/i }).first();
      await redBtn.scrollIntoViewIfNeeded();
      await expect(redBtn).toBeVisible();
      await redBtn.click();
      const spinBtn = page.locator('.tm-roul-spin-btn:visible').first();
      await spinBtn.scrollIntoViewIfNeeded();
      await expect(spinBtn).toBeVisible();
      await expect(spinBtn).toBeEnabled();
    }
  },
  {
    name: 'Cyber Pinball',
    path: '/games/pinball',
    verify: async (page) => {
      await expect(page.locator('section[aria-label*="Pinball"] canvas').first()).toBeVisible();
    }
  },
  {
    name: 'Neon Derby',
    path: '/games/horse-racing',
    verify: async (page) => {
      await expect(page.getByRole('tab', { name: /Win/i })).toBeVisible();
      await expect(page.getByRole('tab', { name: /Exacta/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /START RACE/i })).toBeVisible();
      await expect(page.locator('canvas').first()).toBeVisible();
    }
  },
  {
    name: 'Guess the Meme',
    path: '/games/guess-the-meme',
    verify: async (page) => {
      await expect(page.locator('.tm-guess-enhance-btn, .tm-guess-next-btn').first()).toBeVisible();
      await expect(page.locator('canvas').first()).toBeVisible();
    }
  },
  {
    name: '80s Oracle Ball',
    path: '/games/magic-8-ball',
    verify: async (page) => {
      await expect(page.locator('.tm-8ball-stage').first()).toBeVisible();
      await expect(page.locator('.tm-8ball-sphere').first()).toBeVisible();
    }
  },
  {
    name: 'Higher or Lower',
    path: '/games/higher-or-lower',
    verify: async (page) => {
      await expect(page.locator('.tm-hilow-choice.is-higher')).toBeVisible();
      await expect(page.locator('.tm-hilow-choice.is-lower')).toBeVisible();
    }
  },
  {
    name: 'Neon Coin Dozer',
    path: '/games/coin-pusher',
    verify: async (page) => {
      await expect(page.locator('section[aria-label*="Coin Dozer"] canvas').first()).toBeVisible();
    }
  },
  {
    name: 'Neon 21s Blackjack',
    path: '/games/blackjack',
    verify: async (page) => {
      await expect(page.getByRole('button', { name: /DEAL/i }).first()).toBeVisible();
    }
  },
  {
    name: "Neon Hold'em Poker",
    path: '/games/poker',
    verify: async (page) => {
      await expect(page.locator('.tm-pk-cabinet')).toBeVisible();
      await expect(page.locator('.tm-pk-deal-btn')).toBeVisible();
    }
  },
  {
    name: 'One-Arm Bandit Slots',
    path: '/games/slots',
    verify: async (page) => {
      await expect(page.locator('.tm-bandit-spin-btn').first()).toBeVisible();
    }
  },
  {
    name: 'Meme Match',
    path: '/games/meme-crush',
    verify: async (page) => {
      await expect(page.getByRole('tablist', { name: /Select Meme Match Level/i })).toBeVisible();
    }
  },
  {
    name: 'MEMEDAQ Stocks',
    path: '/games/meme-stock-market',
    verify: async (page) => {
      await expect(page.getByRole('heading', { name: /MEMEDAQ/i, level: 2 })).toBeVisible();
    }
  }
];

for (const vp of VIEWPORTS) {
  test.describe(`Game routes smoke (${vp.name})`, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });

    for (const route of GAME_ROUTES) {
      test(`${route.name} (${route.path}) renders cleanly with no horizontal overflow`, async ({
        page
      }) => {
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await route.verify(page);

        const overflowPx = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflowPx).toBeLessThanOrEqual(2);
        expect(pageErrors).toEqual([]);
      });
    }
  });
}

test.describe('Phase 30 iPhone UX, Joystick, Roulette & Classic Meme Maker', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });

  test('Scrolled Feed -> Joystick Games button scrolls to top cleanly (no black screen)', async ({
    page
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-mobile-dock');

    // Scroll far down past initial memes
    await page.evaluate(() => window.scrollTo(0, 3200));
    await page.waitForTimeout(150);

    await page.locator('.tm-mobile-dock .tm-dock-btn', { hasText: /Play/i }).click();
    await page.waitForSelector('.tm-lobby');
    await page.waitForTimeout(200);

    const state = await page.evaluate(() => {
      const lobby = document.querySelector('.tm-lobby');
      const r = lobby ? lobby.getBoundingClientRect() : null;
      return { scrollY: window.scrollY, top: r?.top ?? -999, height: r?.height ?? 0 };
    });

    expect(state.scrollY).toBeLessThanOrEqual(5);
    expect(state.top).toBeGreaterThanOrEqual(0);
    expect(state.top).toBeLessThan(300);
    expect(state.height).toBeGreaterThan(300);
  });

  test('Roulette table is fully playable on iPhone without clipped board or covered controls', async ({
    page
  }) => {
    await page.goto('/games/roulette', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-roul-board-column');
    await page.waitForTimeout(300);

    const metrics = await page.evaluate(() => {
      const board = document.querySelector('.tm-roul-board-column');
      const spinBtn = document.querySelector('.tm-roul-mobile-actionbar .tm-roul-spin-btn');
      const wallet = document.querySelector('.tm-fixed-wallet-pill');
      const canvas = document.querySelector('.tm-roul-canvas');
      return {
        boardHeight: board ? board.getBoundingClientRect().height : 0,
        spinRect: spinBtn ? spinBtn.getBoundingClientRect().toJSON() : null,
        walletRect: wallet ? wallet.getBoundingClientRect().toJSON() : null,
        wheelWidth: canvas ? canvas.getBoundingClientRect().width : 0
      };
    });

    // Betting board must no longer be crushed into a 112px overflow slot
    expect(metrics.boardHeight).toBeGreaterThanOrEqual(350);
    expect(metrics.spinRect?.height).toBeGreaterThanOrEqual(40);
    expect(metrics.walletRect?.width).toBeGreaterThan(20);
    expect(metrics.wheelWidth).toBeGreaterThanOrEqual(240);

    // Place a Red bet and Spin
    const redBtn = page.locator('.tm-roul-outside-cell.red-zone').first();
    await redBtn.scrollIntoViewIfNeeded();
    await redBtn.click();
    await expect(redBtn.locator('.tm-roul-chip-stack')).toBeVisible();

    const spinAction = page.locator('.tm-roul-mobile-actionbar .tm-roul-spin-btn');
    await expect(spinAction).toBeVisible();
    await expect(spinAction).toBeEnabled();
    await expect(spinAction).toContainText(/SPIN/i);
    await spinAction.click();
    await expect(spinAction).toContainText(/SPINNING/i);
    await expect(page.locator('.tm-roul-wheel-column.is-spinning')).toBeVisible();
    await expect(page.locator('.tm-roul-telemetry-pill')).toBeVisible();

    const spinningWidth = await page.evaluate(() => {
      const c = document.querySelector('.tm-roul-canvas');
      return c ? c.getBoundingClientRect().width : 0;
    });
    expect(spinningWidth).toBeGreaterThanOrEqual(300);
  });

  test('80s Garage banner, Time Dial modal & time warp work cleanly on iPhone', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/games', { waitUntil: 'domcontentloaded' });
    const banner = page.locator('.tm-delorean-banner');
    await expect(banner).toBeVisible();

    await banner.locator('button', { hasText: /Time Dial/i }).click();
    const modal = page.locator('.tm-delorean-modal');
    await expect(modal).toBeVisible();

    await modal.locator('.tm-delorean-era-btn', { hasText: /2000/i }).click();
    await expect(page.locator('.tm-app.tm-era-2015')).toBeVisible();
    await expect(page.locator('.tm-delorean-flyby-layer')).toBeVisible();

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
    expect(pageErrors).toEqual([]);
  });

  test('Simple Meme & GIF Maker has no template clutter and supports upload + Top/Bottom text + PNG export', async ({
    page
  }) => {
    await page.goto('/meme-generator', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-forge');

    // Verify templates UI is removed
    expect(await page.locator('.tm-forge-template-card').count()).toBe(0);
    await expect(page.locator('.tm-forge-upload-hub')).toBeVisible();

    const fileInput = page.locator('.tm-forge input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: buildTinyPngBuffer()
    });

    const topInput = page.locator('#tm-forge-top-text');
    const bottomInput = page.locator('#tm-forge-bottom-text');
    await expect(topInput).toBeVisible();
    await expect(bottomInput).toBeVisible();

    await topInput.fill('TOP MEME TEST');
    await bottomInput.fill('BOTTOM TEXT WORKS');
    await expect(topInput).toHaveValue('TOP MEME TEST');
    await expect(bottomInput).toHaveValue('BOTTOM TEXT WORKS');

    // Size slider updates percentage label smoothly
    const sizeRange = page.locator('.tm-forge-tools input[type="range"]').first();
    await sizeRange.fill('0.12');
    await expect(page.locator('.tm-forge-tools')).toContainText('133%');

    const dlBtn = page.locator('.tm-forge button', { hasText: /Download/i }).first();
    await expect(dlBtn).toBeEnabled();
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await dlBtn.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/i);
  });
});

// Tiny valid PNG buffer for image upload & watermarked PNG export tests
function buildTinyPngBuffer() {
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAADklEQVQI12P4z8DAwMAAAwAB/wL+qSAAAAAASUVORK5CYII=',
    'base64'
  );
}

// Valid 4x4 2-frame animated GIF89a binary helper for client-side GIF burn-in test
function buildTinyAnimatedGifBuffer() {
  const bytes = [
    // Header: GIF89a
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
    // Logical screen descriptor: 4x4, GCT=1 (2 colors), bg=0, aspect=0
    0x04, 0x00, 0x04, 0x00, 0x80, 0x00, 0x00,
    // Global color table (black, white)
    0x00, 0x00, 0x00, 0xff, 0xff, 0xff,
    // Netscape 2.0 loop block
    0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
    // Graphic Control Extension (frame 1, 100ms)
    0x21, 0xf9, 0x04, 0x04, 0x0a, 0x00, 0x00, 0x00,
    // Image descriptor 4x4
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x04, 0x00, 0x04, 0x00, 0x00,
    // LZW min code size 2 + image data (all color 0)
    0x02, 0x04, 0x84, 0x8f, 0x09, 0x05, 0x00,
    // Graphic Control Extension (frame 2, 100ms)
    0x21, 0xf9, 0x04, 0x04, 0x0a, 0x00, 0x00, 0x00,
    // Image descriptor 4x4
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x04, 0x00, 0x04, 0x00, 0x00,
    // LZW min code size 2 + image data (color 1)
    0x02, 0x05, 0x8c, 0x2d, 0x99, 0x87, 0x02, 0x00,
    // Trailer
    0x3b
  ];
  return Buffer.from(bytes);
}

test.describe('Phase 30B Simple Quick Upload, GIF Burn-In, Viral Share & JSON-LD', () => {
  test('QuickUploadBar lets users upload an image, add Top/Bottom text, and Download without templates', async ({
    page
  }) => {
    await page.goto('/browse', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-quick-upload-shell');

    // No template button on QuickUploadBar and no Trending Formats clutter above feed
    await expect(page.locator('button', { hasText: /Pick Template/i })).toHaveCount(0);
    await expect(page.locator('.tm-trending-formats-wrap')).toHaveCount(0);

    const fileInput = page.locator('.tm-quick-upload-shell input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'quick.png',
      mimeType: 'image/png',
      buffer: buildTinyPngBuffer()
    });

    const topField = page.locator('.tm-quick-upload-composer input[aria-label="Top meme text"]');
    const botField = page.locator('.tm-quick-upload-composer input[aria-label="Bottom meme text"]');
    await expect(topField).toBeVisible();
    await topField.fill('WHEN UPLOAD IS INSTANT');
    await botField.fill('AND WATERMARKED ON SHARE');

    const dlBtn = page.locator('.tm-quick-upload-composer button', { hasText: /Download/i });
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await dlBtn.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/i);
  });

  test('/meme-generator opens Meme Forge (upload hub, no template grid) with SoftwareApplication JSON-LD', async ({
    page
  }) => {
    // Old /templates/*-meme-generator URLs redirect in vercel.json (Drake is on legal hold, D-003).
    await page.goto('/meme-generator', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-forge');

    expect(await page.locator('.tm-forge-template-card').count()).toBe(0);
    await expect(page.locator('.tm-forge-upload-hub')).toBeVisible();

    const ldJsonRaw = await page.locator('#tm-dynamic-jsonld').textContent();
    const ldJson = JSON.parse(ldJsonRaw || '{}');
    const nodes = ldJson['@graph'] || [];
    const app = nodes.find((n) => n['@type'] === 'SoftwareApplication');
    expect(app?.url).toContain('/meme-generator');
    expect(nodes.some((n) => n['@type'] === 'BreadcrumbList')).toBe(true);
    // Every marked-up question is really on the page, and opens.
    const faq = nodes.find((n) => n['@type'] === 'FAQPage');
    expect(faq?.mainEntity.length).toBe(4);
    await page.locator('.tm-forge-faq > summary').click();
    for (const q of faq.mainEntity) {
      await page.locator('.tm-forge-faq summary', { hasText: q.name }).click();
      await expect(page.locator('.tm-forge-faq').getByText(q.acceptedAnswer.text)).toBeVisible();
    }
  });

  test('/reels has its own URL, title, canonical and one h1; leaving it restores the feed', async ({ page }) => {
    await page.goto('/reels', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-reels-viewport, .tm-reels-empty');
    await expect(page).toHaveTitle(/Meme Reels/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.thememes.net/reels');
    await expect(page.locator('h1')).toHaveCount(1);
    expect(new URL(page.url()).pathname).toBe('/reels');
    await page.locator('.tm-reels-viewport .tm-reels-pill-btn', { hasText: 'Grid View' }).click();
    await expect(page.locator('.tm-home-layout')).toBeVisible();
    await expect(page).toHaveURL((u) => u.pathname === '/');
    await page.goBack();
    await expect(page.locator('.tm-reels-viewport')).toBeVisible();
    await expect(page).toHaveURL((u) => u.pathname === '/reels');
  });

  test('/gif-meme-maker burns Top & Bottom text into downloaded animated GIF', async ({ page }) => {
    await page.goto('/gif-meme-maker', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-forge');

    const fileInput = page.locator('.tm-forge input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'sample.gif',
      mimeType: 'image/gif',
      buffer: buildTinyAnimatedGifBuffer()
    });

    const dlBtn = page.locator('button', { hasText: /Download GIF/i });
    await expect(dlBtn).toBeVisible({ timeout: 8000 });
    await expect(dlBtn).toBeEnabled();

    await page.locator('#tm-forge-top-text').fill('GIF TOP');
    await page.locator('#tm-forge-bottom-text').fill('GIF BOTTOM');

    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await dlBtn.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.gif$/i);

    const fsMod = await import('node:fs');
    const dlPath = await download.path();
    const savedBytes = fsMod.readFileSync(dlPath);
    expect(savedBytes.subarray(0, 6).toString('ascii')).toBe('GIF89a');
  });

  test('Share on a feed card copies a /m/:id?ref=share link', async ({ page }) => {
    await page.addInitScript(() => {
      window.__copiedText = '';
      try {
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: async (txt) => {
              window.__copiedText = txt;
            }
          },
          configurable: true
        });
      } catch {
        if (navigator.clipboard) {
          navigator.clipboard.writeText = async (txt) => {
            window.__copiedText = txt;
          };
        }
      }
    });

    await page.goto('/browse', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-card.tm-holo-card');

    // The "Remixes" feed tab was removed; remixing now starts from a card or the theatre view.
    const cardCount = await page.locator('.tm-card.tm-holo-card').count();
    expect(cardCount).toBeGreaterThan(0);

    // Share opens the share sheet; "Copy link" copies one deep link tagged ?ref=share&m=<id> (Plan 2.2, T-007)
    await page.locator('.tm-card.tm-holo-card').first().getByRole('button', { name: 'Share meme' }).click();
    await page.getByRole('button', { name: /^Copy link$/ }).first().click();
    await expect.poll(() => page.evaluate(() => window.__copiedText), { timeout: 5000 }).toMatch(
      /\/m\/[^?\s]+\?ref=share&m=[^&\s]+$/
    );
  });
});

test.describe('Las Vegas Slot Arcade & Mobile Audio Recovery', () => {
  test('Slot Arcade switches across all 4 machines cleanly on desktop & iPhone with zero overflow', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/slots', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-slot-switcher-bar');

    // Open Slot Floor directory and verify all 5 cabinets appear
    await page.getByRole('button', { name: /Slot Floor/i }).click();
    const floorGrid = page.locator('.tm-slot-floor-grid');
    await expect(floorGrid).toBeVisible();
    await expect(floorGrid).toContainText(/One-Arm Bandit '85/i);
    await expect(floorGrid).toContainText(/Neon Supernova Special '86/i);
    await expect(floorGrid).toContainText(/Midnight Diner '86/i);
    await expect(floorGrid).toContainText(/Neon Thunder Vault 5000/i);
    await expect(floorGrid).toContainText(/Cyber Herd '86/i);
    // T-018: the Twin Peaks tribute (named TV character) became an original diner theme.
    await expect(floorGrid).not.toContainText(/Jackpots|Dougie|Silver Mustang|Twin Peaks/i);

    // Step up to Midnight Diner '86 (Lucky Lou)
    const dinerCard = floorGrid.locator('.tm-slot-floor-card', { hasText: /Midnight Diner/i });
    await dinerCard.getByRole('button', { name: /Step Up/i }).click();
    await expect(page.locator('.tm-bandit-marquee-title')).toContainText(/MIDNIGHT DINER '86/i);
    // Reels are now 5 animated strip columns (Reel component), not 15 fixed cells.
    await expect(page.locator('.tm-video-reel-col')).toHaveCount(5);

    // Verify 390px iPhone layout fits without horizontal overflow
    let overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    // Toggle Lines, Turbo, select DEMO bet, spin cleanly, verify wallet stays unchanged on DEMO
    await page.getByRole('button', { name: /25 LINES/i }).click();
    await expect(page.getByRole('button', { name: /5 LINES/i })).toBeVisible();
    await page.getByRole('button', { name: /TURBO/i }).click();
    await page.getByRole('button', { name: /DEMO/i }).click();
    const walletBeforeDemo = await page.locator('.tm-bandit-stat-box strong').first().textContent();
    await page.locator('.tm-bandit-spin-btn').click();
    await expect(page.locator('.tm-bandit-spin-btn')).toBeEnabled({ timeout: 5000 });
    const walletAfterDemo = await page.locator('.tm-bandit-stat-box strong').first().textContent();
    expect(walletAfterDemo).toBe(walletBeforeDemo);

    // Switch to Thunder Vault 5000 via top tab bar and test Ante +25% + VIP High-Roller Neons
    await page.getByRole('tab', { name: /Thunder 5000/i }).click();
    await expect(page.locator('.tm-bandit-marquee-title')).toContainText(/NEON THUNDER VAULT 5000/i);
    await expect(page.locator('[data-testid="slot-neon-crown"]')).toBeVisible();
    await expect(page.locator('[data-testid="slot-neon-rail-left"]')).toBeVisible();
    await expect(page.locator('[data-testid="slot-neon-rail-right"]')).toBeVisible();
    await expect(page.locator('.tm-bandit-chip-btn.vip')).toContainText(/M\$25(\.00)?/);
    await expect(page.locator('.tm-slot-jackpot-leds')).toContainText(/GRAND/i);
    await page.getByRole('button', { name: /ANTE \+25%/i }).click();
    await expect(page.getByRole('button', { name: /ANTE \+25% ON/i })).toBeVisible();

    overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    // Switch to Cyber Stampede '86 (5x4 grid = 20 cells, 1,024 Ways) and test Staked Spin + Neon Crown
    await page.getByRole('tab', { name: /Herd '86/i }).click();
    await expect(page.locator('.tm-bandit-marquee-title')).toContainText(/CYBER HERD '86/i);
    await expect(page.locator('[data-testid="slot-neon-crown"]')).toBeVisible();
    await expect(page.locator('.tm-video-reel-col')).toHaveCount(5);
    await expect(page.locator('.tm-video-reel-bezel')).toHaveClass(/rows-4/);
    await page.locator('.tm-bandit-chip-btn', { hasText: /^M\$1\.25$/ }).first().click();
    await page.locator('.tm-bandit-spin-btn').click();
    await expect(page.locator('.tm-bandit-spin-btn')).toBeEnabled({ timeout: 5000 });

    // Switch to Neon Special '86 (5th flagship cabinet) and verify 6 powerups + chase lights + neons + house edge
    await page.getByRole('tab', { name: /Neon Special/i }).click();
    await expect(page.locator('.tm-bandit-marquee-title')).toContainText(/NEON SUPERNOVA SPECIAL '86/i);
    await expect(page.locator('[data-testid="slot-neon-crown"]')).toBeVisible();
    await expect(page.locator('.tm-neon-pw-btn')).toHaveCount(6);
    // House-edge strip left the cabinet in the 18 Nov one-screen slots pass (250323b).

    overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    // Switch back to classic One-Arm Bandit '85 and check desktop layout + Rules drawer
    await page.getByRole('tab', { name: /Bandit '85/i }).click();
    await expect(page.locator('.tm-bandit-drum-col')).toHaveCount(3);
    await expect(page.locator('.tm-bandit-arm-ball')).toBeVisible();
    await expect(page.locator('[data-testid="slot-neon-crown"]')).toHaveCount(0);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: /How to play/i }).click();
    await expect(page.locator('.tm-slot-help-card')).toBeVisible();
    overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    expect(pageErrors).toEqual([]);
  });

  test('Slot Machine survives 12 consecutive pulls including out-of-tokens Demo auto-switch', async ({
    page
  }) => {
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      // Network-level 401/404s come from the test fixture's fakes (tests/storageStub.js), not app code.
      const fromFixture =
        /^Failed to load resource/.test(msg.text()) && /supabase\.co|\/_vercel\//.test(msg.location()?.url || '');
      if (msg.type() === 'error' && !fromFixture) {
        consoleErrors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    // Start from a small balance so the 12 pulls still run out and test the Demo auto-switch (welcome is 200 since 7 Dec 2026)
    await page.addInitScript(() => localStorage.setItem('tm_tokens_balance_v2', '20'));
    await page.goto('/games/slots', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tm-slot-switcher-bar');

    // Select Neon Thunder Vault 5000 (most expensive VIP neon cabinet), enable Turbo, set an M$2.50 wager
    await page.getByRole('tab', { name: /Thunder 5000/i }).click();
    await expect(page.locator('[data-testid="slot-neon-crown"]')).toBeVisible();
    await page.getByRole('button', { name: /TURBO/i }).click();
    await page.locator('.tm-bandit-chip-btn', { hasText: /^M\$2\.50$/ }).first().click();

    // Perform 12 consecutive pulls (will drain initial 20-25 tokens and auto-step down to Demo without locking)
    for (let i = 0; i < 12; i += 1) {
      const wheelBtn = page.locator('.tm-wheel-spin-cta');
      if (await wheelBtn.isVisible().catch(() => false)) {
        await wheelBtn.click();
        await expect(wheelBtn).toBeHidden({ timeout: 6000 });
      } else {
        const spinBtn = page.locator('.tm-bandit-spin-btn');
        await expect(spinBtn).toBeEnabled({ timeout: 6000 });
        await spinBtn.click();
      }
      await page.waitForTimeout(80);
      await expect(page.locator('.tm-bandit-spin-btn')).toBeEnabled({ timeout: 6000 });
    }

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('Radio button toggles and survives visibility interruption without errors', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/games/higher-or-lower', { waitUntil: 'domcontentloaded' });
    const radioBtn = page.locator('button.tm-radio-toggle').first();
    await expect(radioBtn).toBeVisible();
    await radioBtn.click();
    await expect(radioBtn).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      window.dispatchEvent(new Event('pageshow'));
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
    await page.waitForTimeout(150);
    await expect(radioBtn).toHaveAttribute('aria-pressed', 'true');

    expect(pageErrors).toEqual([]);
  });

  // T-016: no visible control opens the fullscreen EQ since MemesRadio / MusicEqualizer left the page
  // (the overlay is still mounted in App.jsx). Cormac to decide: bring an entry point back, or retire it.
  test.fixme('Graphic Equalizer & Fullscreen Music Equalizer Mode work across viewports without overflow', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Open station/EQ picker popover via the top chevron button
    await page.locator('.tm-radio-chevron-btn').first().click();
    await expect(page.locator('.tm-radio-popover')).toBeVisible();

    // Launch Full-Screen Music Equalizer Mode
    await page.getByRole('button', { name: /Open Fullscreen Music Equalizer/i }).first().click();
    const overlay = page.locator('.tm-eq-fs-overlay');
    await expect(overlay).toBeVisible();
    await expect(overlay.locator('canvas.tm-eq-fs-canvas')).toBeVisible();
    await expect(overlay.locator('.tm-eq-panel')).toBeVisible();

    // Switch visualizer modes & apply Bass Boost preset + adjust a band slider
    await overlay.getByRole('button', { name: /Mirror/i }).click();
    await overlay.getByRole('button', { name: /Cyber Ring/i }).click();
    await overlay.getByRole('button', { name: /CRT Scope/i }).click();
    await overlay.locator('.tm-eq-preset-btn', { hasText: 'Bass+' }).click();
    const firstBand = overlay.locator('.tm-eq-vertical-range').first();
    await firstBand.fill('6');

    let overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    // Verify desktop layout of Full-Screen Equalizer
    await page.setViewportSize({ width: 1280, height: 800 });
    await overlay.getByRole('button', { name: /Spectrum/i }).click();
    overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    // Exit Full-Screen Equalizer cleanly
    await overlay.getByRole('button', { name: /Exit Full-Screen Music Equalizer/i }).click();
    await expect(overlay).toBeHidden();
    expect(pageErrors).toEqual([]);
  });

  test('Mobile Extras Drawer Fullscreen EQ auto-closes drawer + 80s Characters & Night Viper/Sky Patrol flybys work', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // 1. Open Extras drawer and click Fullscreen Equalizer inside it — drawer must close so EQ is on top
    const extrasBtn = page.getByRole('button', { name: /Extras|More/i }).first();
    if (await extrasBtn.isVisible()) {
      await extrasBtn.click();
      const drawer = page.locator('.tm-extras-drawer-backdrop');
      if (await drawer.isVisible()) {
        await drawer.getByRole('button', { name: /Equalizer|Fullscreen/i }).first().click();
        await expect(page.locator('.tm-eq-fs-overlay')).toBeVisible();
        await expect(drawer).toBeHidden();
        await page.locator('.tm-eq-fs-overlay').getByRole('button', { name: /Exit Full-Screen/i }).click();
      }
    }

    // 2. Verify 1980s Characters digital faces strip, dossier 1985 price, and Night Viper/Sky Patrol chopper flybys (T-019: no Airwolf/Blue Thunder).
    // Since the 20 Nov home redesign the strip lives in the arcade lobby (and deep in the feed on phones).
    await page.goto('/games', { waitUntil: 'domcontentloaded' });
    const castBar = page.locator('.tm-80s-cast-bar').first();
    await castBar.scrollIntoViewIfNeeded();
    await expect(castBar).toBeVisible();
    expect(await castBar.locator('.tm-80s-face-chip').count()).toBeGreaterThanOrEqual(13);
    await castBar.locator('.tm-80s-face-chip', { hasText: /Spike/i }).click();
    await expect(castBar.locator('.tm-80s-dossier-card')).toContainText(/Original 1985 garage-punk drummer/i);
    await expect(castBar.locator('.tm-80s-dossier-card')).toContainText(/\$1\.25/);

    await castBar.locator('.tm-80s-chopper-btn.is-airwolf').click();
    await expect(page.locator('.tm-win-chopper-unit.is-airwolf')).toBeVisible();
    await expect(page.locator('.tm-win-chopper-unit.is-airwolf')).toContainText(/NIGHT VIPER/);
    await expect(page.locator('body')).not.toContainText(/Airwolf|Blue Thunder|Stringfellow/i);

    await castBar.locator('.tm-80s-chopper-btn.is-bluethunder').click();
    await expect(page.locator('.tm-win-chopper-unit.is-bluethunder')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('MEMEDAQ Stock Market displays macro regime, Sentiment gauge, and trading without overflow', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games/meme-stock-market', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.tm-stocks-regime-pill')).toBeVisible();
    await expect(page.getByText(/Sentiment \d+\/100/i)).toBeVisible();

    const buyBtn = page.locator('.tm-stock-trade-btn.buy').first();
    await expect(buyBtn).toBeVisible();
    await buyBtn.click();

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
    expect(pageErrors).toEqual([]);
  });

  // T-016: the K.I.T.T. AI assistant was removed from the site on 19 Nov (413a1cc); the component
  // file is still in the repo. Retire this test if the assistant is not coming back.
  test.fixme('AI Assistant exposes clear iPhone Speech Engine modes and Test Voice without errors', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games', { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: /🤖 AI/i }).click();
    const panel = page.locator('.tm-ai-copilot-panel');
    await expect(panel).toBeVisible();

    const engineSelect = panel.locator('select[aria-label="Speech engine mode"]');
    await expect(engineSelect).toBeVisible();
    await engineSelect.selectOption('synth');
    await panel.getByRole('button', { name: /🔊 Test/i }).click();

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
    expect(pageErrors).toEqual([]);
  });

  test("Neon Hold'em Poker deals, bets with chips, and fits iPhone/iPad/Desktop without overflow", async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    for (const vp of [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 }
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/games/poker', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.tm-pk-cabinet')).toBeVisible();
      const dealBtn = page.locator('.tm-pk-deal-btn');
      if (await dealBtn.isVisible() && (await dealBtn.isEnabled())) {
        await dealBtn.click();
        await expect(page.locator('.tm-pk-hand-rank-pill')).toBeVisible();
        if (vp.width === 1280) {
          const callOrCheckBtn = page.locator('.tm-pk-act-btn.check');
          await expect(callOrCheckBtn).toBeVisible({ timeout: 5000 });
          await callOrCheckBtn.click();
          // AI turns complete and deal the flop (or showdown if all bots fold) without freezing on Dealing cards...
          await expect(
            page.locator('.tm-pk-board .tm-pk-card, .tm-pk-showdown-banner').first()
          ).toBeVisible({ timeout: 8000 });
        }
      }
      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflowPx).toBeLessThanOrEqual(2);
    }

    expect(pageErrors).toEqual([]);
  });

  test('Mobile modal close buttons are clear >= 44px tap targets and Pinball stays unobstructed on iPhone', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games', { waitUntil: 'domcontentloaded' });

    // Open Rewards Vault modal & verify prominent Close button >= 44px
    await page.locator('.tm-lobby').getByRole('button', { name: /M\$/ }).first().click();
    const closeBtn = page.locator('.tm-modal-sticky-header button', { hasText: /Close/i }).first();
    await expect(closeBtn).toBeVisible();
    const box = await closeBtn.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(42);
    await closeBtn.click();

    // Navigate to Pinball on iPhone and verify canvas bounding box is prominently visible
    await page.goto('/games/pinball', { waitUntil: 'domcontentloaded' });
    const canvas = page.locator('.tm-pin2-canvas');
    await expect(canvas).toBeVisible();
    const cBox = await canvas.boundingBox();
    expect(cBox.height).toBeGreaterThan(360);

    // Navigate to Horse Racing on iPhone and start a race with live track cam
    await page.goto('/games/horse-racing', { waitUntil: 'domcontentloaded' });
    const derbyCanvas = page.locator('.tm-derby-canvas');
    await expect(derbyCanvas).toBeVisible();
    const derbyBox = await derbyCanvas.boundingBox();
    expect(derbyBox.height).toBeGreaterThanOrEqual(280);
    await page.locator('.tm-derby-primary-btn').first().click();
    await expect(page.locator('.tm-derby-canvas.is-live-race')).toBeVisible();

    // Launch Slots from scrolled feed on iPhone & switch across all 4 jackpot machines cleanly
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.goto('/games/slots', { waitUntil: 'domcontentloaded' });
    for (const label of [/Neon Special/i, /Diner '86/i, /Thunder/i, /Herd '86/i, /Bandit/i]) {
      const tab = page.locator('.tm-slot-tab-btn', { hasText: label }).first();
      await expect(tab).toBeVisible();
      await tab.click();
      await expect(page.locator('.tm-bandit-cabinet')).toBeVisible();
      const spinBox = await page.locator('.tm-bandit-spin-btn').first().boundingBox();
      expect(spinBox).not.toBeNull();
      expect(spinBox.height).toBeGreaterThan(20);
    }

    expect(pageErrors).toEqual([]);
  });

  // The dual-direction hero was removed in the 20 Nov home redesign (7a6accf); the iPhone App
  // modal now opens from the desktop/tablet navbar "App" button (checked at 1280 below).
  test('80s Cars, Oracle Ball, iPhone App Modal & Upgraded Pinball work cleanly', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('footer').getByRole('button', { name: /iPhone App Guide/i }).click();
    const iphoneModal = page.locator('.tm-iphone-modal');
    await expect(iphoneModal).toBeVisible();
    await expect(iphoneModal).toContainText(/Add to Home Screen/i);
    await iphoneModal.locator('.tm-modal-sticky-header button').click();
    await expect(iphoneModal).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/games', { waitUntil: 'domcontentloaded' });
    const overflowHome = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowHome).toBeLessThanOrEqual(2);

    // Switch 80s Iconic Cars in the Garage banner
    const banner = page.locator('.tm-delorean-banner');
    await banner.scrollIntoViewIfNeeded();
    for (const carShort of [/Razor/i, /Whale-Tail/i, /Flat-Six/i]) {
      const chip = banner.locator('.tm-80s-car-chip', { hasText: carShort });
      await expect(chip).toBeVisible();
      await chip.click();
      await expect(page.locator('.tm-delorean-flyby-layer')).toBeVisible();
    }

    // Visit /games/magic-8-ball and shake the 80s Oracle Ball
    await page.goto('/games/magic-8-ball', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.tm-8ball-sphere')).toBeVisible();
    await page.locator('.tm-8ball-shake-cta').click();
    await page.waitForTimeout(1150);
    await expect(page.locator('.tm-8ball-tri-text')).toBeVisible();

    // Verify upgraded Pinball 3-Way Nudge & Magna-Save buttons on iPhone
    await page.goto('/games/pinball', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.tm-pin2-canvas')).toBeVisible();
    await expect(page.locator('[aria-label="Mobile 3-Way Nudge"] button')).toHaveCount(3);
    await expect(page.locator('button[aria-label="Activate Magna-Save"]')).toBeVisible();

    const overflowPinball = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPinball).toBeLessThanOrEqual(2);

    expect(pageErrors).toEqual([]);
  });

  test("Neon Bingo '86 works end-to-end (blower, calls, manual dab, false-call tomato boo, Ceefax 888, zero overflow)", async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/games/neon-bingo', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/80s Neon Bingo/i);
    await expect(page.locator('.tm-bingo-arena')).toBeVisible();
    await expect(page.locator('.tm-bingo-cage-canvas')).toBeVisible();
    await expect(page.locator('.tm-shout-bingo-btn')).toBeVisible();

    // Switch to manual caller speed so timer draws don't race assertions
    await page.locator('.tm-bingo-speed-select').selectOption('manual');
    await page.locator('.tm-bingo-primary-btn').click();
    await expect(page.locator('.tm-bingo-ball-counter')).toContainText('1/90 DRAWN');
    await expect(page.locator('.tm-bingo-current-orb .tm-orb-num')).toBeVisible();

    // Draw until a called number appears on the player's card and manually stamp it with the Neon Dabber
    for (let i = 0; i < 15; i++) {
      const callableCount = await page.locator('.tm-ticket-cell.is-callable').count();
      if (callableCount > 0) break;
      await page.locator('.tm-bingo-primary-btn').click();
    }
    const firstCallable = page.locator('.tm-ticket-cell.is-callable').first();
    await expect(firstCallable).toBeVisible();
    await firstCallable.click();
    await expect(page.locator('.tm-ticket-cell.is-number.is-dabbed')).toHaveCount(1);

    // Clicking SHOUT BINGO with no valid win triggers crowd BOOOOOO + flying tomato splats
    await page.locator('.tm-shout-bingo-btn').click();
    await expect(page.locator('.tm-bingo-crowd-banner.is-boo')).toBeVisible();
    await expect(page.locator('.tm-bingo-crowd-banner.is-boo')).toContainText(/BOOOOOO!! FALSE BINGO CALL/i);
    await expect(page.locator('.tm-bingo-tomato-layer')).toBeVisible();

    // Toggle teletext P.888 mode & open All 90 Comedy Calls drawer
    await page.getByTitle(/Page 888 Teletext/).click();
    await expect(page.locator('.tm-bingo-blower-head')).toContainText(/TELETEXT 888/i);
    await page.getByTitle(/Browse all 90 classic 1986 Bingo callouts/).click();
    await expect(page.locator('.tm-bingo-dict-drawer')).toContainText(/Two Little Ducks/i);
    await page.locator('.tm-bingo-dict-drawer').getByRole('button', { name: /Close/i }).click();

    // Switch to 75-Ball Vegas 5x5 card format
    // The format chips are locked during a round, so start fresh ("75-Ball Vegas" became "🇺🇸 75").
    await page.goto('/games/neon-bingo', { waitUntil: 'domcontentloaded' });
    await page.locator('.tm-bingo-chip', { hasText: '🇺🇸 75' }).click();
    await expect(page.locator('.tm-bingo-75-head')).toBeVisible();

    // Verify zero horizontal overflow across mobile, tablet, and desktop
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(
        overflowPx,
        `Horizontal overflow ${overflowPx}px on /games/neon-bingo at ${vp.name}`
      ).toBeLessThanOrEqual(2);
    }

    expect(pageErrors).toEqual([]);
  });

  test('Shareable Boss/Prank screens & new Game routes load cleanly with SEO metadata and interactive features', async ({
    page
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });

    // Fake video-call boss screen (brand names removed from the UI; only the page title says "style")
    await page.goto('/fake-teams-zoom-call-screen', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Fake Teams & Zoom-Style Call Screen/i);
    await expect(page.locator('.tm-boss-overlay')).toBeVisible();
    await expect(page.getByRole('button', { name: /Share Screen/i })).toBeVisible();
    await expect(page.getByText('Team Call', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: /Switch to Video Meeting style/i }).click();
    await expect(page.getByText('Video Meeting', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: /Trigger Incoming Boss Call/i }).click();
    await expect(page.getByText(/Richard Vance \(VP of Synergy\)/i)).toBeVisible();

    // Fake Hacker Terminal Boss Screen
    await page.goto('/fake-hacker-terminal-screen', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Fake Hacker Terminal/i);
    await expect(page.locator('.tm-boss-overlay')).toBeVisible();
    await expect(page.getByRole('button', { name: /Share Screen/i })).toBeVisible();

    // Fake Enterprise AI Workspace Boss Screen
    await page.goto('/fake-ai-workspace-boss-screen', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Fake AI Dashboard/i);
    await expect(page.locator('.tm-boss-overlay')).toBeVisible();
    await expect(page.getByRole('button', { name: /Share Screen/i })).toBeVisible();

    // Findable game SEO routes keep their own titles after the app loads (seoEngine fix, T-016)
    await page.goto('/games/speed-swipe', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Meme Speed Swipe/i, { timeout: 10000 });
    // Speed Swipe is a full-screen deck now, not a GameShell cabinet, so it has no shell Share button.

    await page.goto('/games/meme-battle-arena', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Meme Battle Arena/i, { timeout: 10000 });
    // The battle arena is also full-screen (BattleArena.jsx, no GameShell), so no shell Share button.

    // Lobby shows Retro Cabinets + Funny Boss Key & Prank Screens section
    await page.goto('/games', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible();
    await page.getByTestId('lobby-realm-pranks').click();
    await expect(page.getByRole('heading', { name: /Fake screens & office disguises/i })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('thememes.net watermark writes a single M-tube badge and never doubles on re-stamp', async ({
    page
  }) => {
    // 1. Direct spy verification against canvasMutator.stampArcadeCartridgeFooter
    const textCalls = [];
    const fillColors = [];
    let currentFill = '';
    const spyCtx = {
      canvas: { width: 800, height: 600 },
      font: '',
      globalAlpha: 1,
      lineWidth: 1,
      strokeStyle: '',
      shadowColor: '',
      shadowBlur: 0,
      textAlign: 'left',
      textBaseline: 'alphabetic',
      get fillStyle() {
        return currentFill;
      },
      set fillStyle(val) {
        currentFill = val;
        fillColors.push(val);
      },
      save() {},
      restore() {},
      measureText(txt) {
        return { width: txt.length * 8 };
      },
      beginPath() {},
      roundRect() {},
      rect() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      fill() {},
      stroke() {},
      fillRect() {},
      strokeRect() {},
      fillText(txt) {
        textCalls.push({ txt, color: currentFill });
      }
    };

    // Phase 35.3e watermark (dfb8025): dark pill, pink "M" tube mark and pale-cyan `thememes.net`.
    stampArcadeCartridgeFooter(spyCtx, 800, 600);
    expect(textCalls).toEqual([{ txt: 'thememes.net', color: '#e2fdff' }]);
    expect(fillColors).toContain('#07060f');
    expect(fillColors).toContain('#e2fdff');

    // 2. Real Chromium canvas pixel verification: pre-existing wider legacy bottom-right stamp is cleanly replaced
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const pixelCheck = await page.evaluate((fnSrc) => {
      const stampFn = new Function(`return (${fnSrc})`)();
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');

      // Bright magenta background
      ctx.fillStyle = '#e0e7ff';
      ctx.fillRect(0, 0, 800, 600);

      // Simulate an older wide legacy `#070810` + `#00f3ff` pill extending left of x=520
      const legacyX = 430;
      const legacyY = 562;
      ctx.fillStyle = '#070810';
      ctx.fillRect(legacyX, legacyY, 350, 30);
      ctx.fillStyle = '#00f3ff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('THE MEMES.net  www.thememes.net', legacyX + 12, legacyY + 20);

      // Stamp new badge
      stampFn(ctx, 800, 600);

      // Verify legacy left overhang region around x=440..515 no longer has bright cyan pixels
      const leftData = ctx.getImageData(435, legacyY, 85, 30).data;
      let strayCyanPixels = 0;
      for (let i = 0; i < leftData.length; i += 4) {
        if (leftData[i] < 75 && leftData[i + 1] > 175 && leftData[i + 2] > 200) {
          strayCyanPixels += 1;
        }
      }

      // Verify the bottom-right badge has its dark pill and pale-cyan #e2fdff lettering
      // (the #e0e7ff page background has g=231, so g > 240 only matches the text)
      const rightData = ctx.getImageData(600, 560, 190, 26).data;
      let badgeTextPixels = 0;
      let badgeDarkPixels = 0;
      for (let i = 0; i < rightData.length; i += 4) {
        if (rightData[i] > 200 && rightData[i + 1] > 240 && rightData[i + 2] > 240) badgeTextPixels += 1;
        if (rightData[i] < 90 && rightData[i + 1] < 90 && rightData[i + 2] < 110) badgeDarkPixels += 1;
      }

      return { strayCyanPixels, badgeTextPixels, badgeDarkPixels };
    }, stampArcadeCartridgeFooter.toString());

    expect(pixelCheck.strayCyanPixels).toBe(0);
    expect(pixelCheck.badgeTextPixels).toBeGreaterThan(20);
    expect(pixelCheck.badgeDarkPixels).toBeGreaterThan(200);
  });
});

test.describe('T-045 report buttons in Reels and the fullscreen view', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 }
  ]) {
    test(`Reels: report sheet opens, Escape keeps you in Reels, hide moves on (${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto('/reels', { waitUntil: 'domcontentloaded' });
      const slide = page.locator('.tm-reels-slide.active');
      const btn = slide.locator('.tm-reels-report-pill');
      await expect(btn).toBeVisible({ timeout: 15000 });
      const box = await btn.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      const title = await slide.locator('.tm-reels-title').innerText();
      await btn.click();
      const sheet = page.locator('.tm-report-sheet');
      await expect(sheet).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
      await expect(slide.locator('.tm-reels-title')).toHaveText(title);

      await btn.click();
      await sheet.locator('.tm-report-secondary').click();
      await expect(sheet).toBeHidden();
      await expect(page.locator('.tm-reels-title', { hasText: title })).toHaveCount(0);
      expect(new URL(page.url()).pathname).toBe('/reels');
    });

    test(`Fullscreen: Escape closes only the sheet; hiding closes the view (${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto('/reels', { waitUntil: 'domcontentloaded' });
      await page.locator('.tm-reels-slide.active .tm-reels-title').click();
      const theater = page.locator('.tm-theater-modal');
      const btn = theater.locator('.tm-theater-report-btn');
      await expect(btn).toBeVisible({ timeout: 15000 });
      await btn.click();
      const sheet = page.locator('.tm-report-sheet');
      await expect(sheet).toBeVisible();
      await page.locator('.tm-report-cancel').focus();
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
      await expect(theater).toBeVisible();

      await btn.click();
      await sheet.locator('.tm-report-secondary').click();
      await expect(sheet).toBeHidden();
      await expect(theater).toBeHidden();
    });
  }
});

test.describe('Phase 33.5 ReportSheet & Moderation Queue layout', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 }
  ]) {
    test(`ReportSheet & /admin/moderation at ${vp.width}x${vp.height}`, async ({ page }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize(vp);
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      const reportBtn = page.locator('button[aria-label*="Report" i]').first();
      await expect(reportBtn).toBeVisible({ timeout: 15000 });
      await reportBtn.click();

      const sheet = page.locator('.tm-report-sheet');
      await expect(sheet).toBeVisible({ timeout: 5000 });

      const sheetOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(sheetOverflow).toBeLessThanOrEqual(2);

      await page.locator('.tm-report-cancel').click();
      await expect(sheet).toBeHidden({ timeout: 5000 });

      await page.goto('/admin/moderation', { waitUntil: 'domcontentloaded' });
      const modPage = page.locator('.tm-mod-page');
      await expect(modPage).toBeVisible({ timeout: 10000 });
      await expect(modPage).toContainText(/Moderators only/i);

      const modOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(modOverflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});


test.describe('Phase 33.6 Honest Accounts & Magic Link', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 }
  ]) {
    test(`Fake cache purge, no Quick Play, Magic Link stays signed out at ${vp.width}x${vp.height}`, async ({ page }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.route('**/auth/v1/otp*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({})
        });
      });

      await page.setViewportSize(vp);
      await page.goto('/', { waitUntil: 'domcontentloaded' });

      // Inject a stale fake local user from before 33.6 and reload: boot must purge it.
      await page.evaluate(() => {
        localStorage.setItem(
          'tm_user',
          JSON.stringify({
            id: 'arcade-12345',
            username: 'FakeBoss',
            verified: true,
            provider: 'ArcadePass'
          })
        );
      });
      await page.reload({ waitUntil: 'domcontentloaded' });

      await expect(page.locator('.tm-nav')).toBeVisible({ timeout: 15000 });
      const purgedUser = await page.evaluate(() => localStorage.getItem('tm_user'));
      expect(purgedUser).toBeNull();

      // Open AuthModal using desktop Sign In button or the phone account button in the top bar
      const desktopSignIn = page.locator('.tm-auth-cta');
      if (await desktopSignIn.isVisible()) {
        await desktopSignIn.click();
      } else {
        const mobileProfileBtn = page.getByTestId('nav-account');
        await expect(mobileProfileBtn).toBeVisible({ timeout: 5000 });
        await mobileProfileBtn.click();
      }

      const authModal = page.locator('.tm-auth-modal');
      await expect(authModal).toBeVisible({ timeout: 5000 });

      // Quick Play must no longer exist
      await expect(authModal.getByRole('button', { name: /Quick Play/i })).toHaveCount(0);

      // Submit Magic Link without clicking emailed link: confirmation appears, user remains signed out
      await authModal.locator('.tm-auth-tab', { hasText: /Magic Link/i }).click();
      await authModal.locator('input[type="email"]').fill('honest.check@example.com');
      await authModal.getByRole('button', { name: /Send Magic Link/i }).click();

      await expect(authModal.locator('.tm-auth-feedback')).toContainText(/Magic Link sent/i, {
        timeout: 5000
      });
      const userAfterMagic = await page.evaluate(() => localStorage.getItem('tm_user'));
      expect(userAfterMagic).toBeNull();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.7 Rate Limits & Arcade Cooldown Copy', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 }
  ]) {
    test(`Vote and comment 429 cooldowns render friendly arcade toast at ${vp.width}x${vp.height}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // Mock feed with one deterministic approved server meme so vote/comment hit the mocked RPC/Edge paths
      await page.route('**/rest/v1/memes*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: '00000000-0000-4000-8000-000000000999',
              title: 'Rate Limit Check Meme',
              category: 'dank',
              image_url: '/seed/seed-dank-01.webp',
              author_name: 'NeonOtter_337',
              score: 5,
              reactions: { '🔥': 1, '💀': 0, '😂': 0, '🗿': 0 },
              media_type: 'image',
              status: 'approved',
              created_at: new Date().toISOString(),
              comments: []
            }
          ])
        });
      });

      // Mock anonymous session creation & vote/comment rate-limit responses
      await page.route('**/auth/v1/signup*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-anon-jwt',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh',
            user: {
              id: '00000000-0000-4000-8000-000000000337',
              is_anonymous: true,
              aud: 'authenticated',
              role: 'authenticated'
            }
          })
        });
      });
      await page.route('**/rest/v1/rpc/get_my_profile*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, id: '00000000-0000-4000-8000-000000000337', role: 'user' })
        });
      });
      await page.route('**/rest/v1/rpc/cast_vote*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: false,
            error: 'rate_limited',
            retry_after_seconds: 240,
            message: '⏳ Cool your jets, speed racer. Try again in 4 min.'
          })
        });
      });
      await page.route('**/functions/v1/post-comment*', async (route) => {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          headers: { 'Retry-After': '9' },
          body: JSON.stringify({
            ok: false,
            error: 'rate_limited',
            retry_after_seconds: 9,
            message: '⏳ Cool your jets, speed racer. Try again in 9 sec.'
          })
        });
      });

      await page.setViewportSize(vp);
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      const firstCard = page.locator('.tm-card').first();
      await expect(firstCard).toBeVisible({ timeout: 15000 });
      await expect(firstCard).toContainText(/Rate Limit Check Meme/i);

      // Trigger upvote -> hits mocked rate_limited:240 -> 4 min arcade toast
      await firstCard.getByRole('button', { name: 'Upvote meme' }).click();
      await expect(page.locator('.tm-goblin-toast')).toContainText(
        /Cool your jets, speed racer\. Try again in 4 min\./i,
        { timeout: 5000 }
      );

      // Open comments on first card and post -> hits mocked 429 -> 9 sec arcade toast
      await firstCard.getByRole('button', { name: 'Comments', exact: true }).click();
      const commentInput = firstCard.locator('.tm-comment-form input');
      await expect(commentInput).toBeVisible({ timeout: 5000 });
      await commentInput.fill('testing rate limit toast');
      await firstCard.locator('.tm-comment-form button[type="submit"]').click();
      await expect(page.locator('.tm-goblin-toast')).toContainText(
        /Cool your jets, speed racer\. Try again in 9 sec\./i,
        { timeout: 5000 }
      );

      // The same refusal must show when a meme is opened from the Today page (T-077).
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.locator('.tm-today-meme').first().click();
      await page.locator('[class*="tm-theater"] button', { hasText: '▲' }).first().click();
      await expect(page.locator('.tm-goblin-toast')).toContainText(/Cool your jets, speed racer/i, { timeout: 5000 });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.8 Tamper-Resistant Votes, Reactions, Comments & Notifications', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 }
  ]) {
    test(`Votes, reactions, and author comment delete use server RPCs/RLS cleanly at ${vp.width}x${vp.height}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      const callerId = '00000000-0000-4000-8000-000000000338';
      const otherId = '00000000-0000-4000-8000-000000000999';
      const memeId = '00000000-0000-4000-8000-000000000888';
      const otherCommentId = '00000000-0000-4000-8000-000000000701';
      const ownCommentId = '00000000-0000-4000-8000-000000000702';

      let legacyScoreCalls = 0;
      const castVoteBodies = [];
      const toggleReactionBodies = [];
      let deleteCommentCalled = false;

      await page.route('**/rest/v1/memes*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: memeId,
              title: 'Tamper Resistant Engagement Meme',
              category: 'dank',
              image_url: '/og/seed-dank-01.png',
              author_name: 'NeonOtter_338',
              score: 5,
              reactions: { '🔥': 1, '💀': 0, '😂': 0, '🗿': 0 },
              media_type: 'image',
              status: 'approved',
              created_at: new Date().toISOString(),
              comments: [
                {
                  id: otherCommentId,
                  meme_id: memeId,
                  author_name: 'OtherMemer',
                  body: 'Someone else comment',
                  user_id: otherId,
                  created_at: new Date().toISOString()
                }
              ]
            }
          ])
        });
      });

      await page.route('**/auth/v1/signup*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-anon-jwt-338',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-338',
            user: {
              id: callerId,
              is_anonymous: true,
              aud: 'authenticated',
              role: 'authenticated'
            }
          })
        });
      });
      await page.route('**/rest/v1/rpc/get_my_profile*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, id: callerId, role: 'user' })
        });
      });
      await page.route('**/rest/v1/votes*', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });
      await page.route('**/rest/v1/reactions*', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });
      await page.route('**/rest/v1/notifications*', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });
      await page.route('**/rest/v1/rpc/increment_meme_score*', async (route) => {
        legacyScoreCalls += 1;
        await route.fulfill({ status: 403, contentType: 'application/json', body: '{}' });
      });
      await page.route('**/rest/v1/rpc/cast_vote*', async (route) => {
        const body = route.request().postDataJSON();
        castVoteBodies.push(body);
        const dir = Number(body?.p_direction || 0);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            meme_id: memeId,
            user_vote: dir,
            score: 5 + dir,
            changed: true
          })
        });
      });
      await page.route('**/rest/v1/rpc/toggle_reaction*', async (route) => {
        const body = route.request().postDataJSON();
        toggleReactionBodies.push(body);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            meme_id: memeId,
            emoji: body?.p_emoji || '🔥',
            active: Boolean(body?.p_active),
            reactions: { '🔥': body?.p_active ? 2 : 1, '💀': 0, '😂': 0, '🗿': 0 }
          })
        });
      });
      await page.route('**/functions/v1/post-comment*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            comment: {
              id: ownCommentId,
              meme_id: memeId,
              author_name: 'AnonMemer',
              body: 'My own server comment',
              user_id: callerId,
              created_at: new Date().toISOString()
            }
          })
        });
      });
      await page.route('**/rest/v1/comments*', async (route) => {
        if (route.request().method() === 'DELETE') {
          deleteCommentCalled = true;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([{ id: ownCommentId }])
          });
          return;
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });

      await page.setViewportSize(vp);
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      const firstCard = page.locator('.tm-card').first();
      await expect(firstCard).toBeVisible({ timeout: 15000 });
      await expect(firstCard).toContainText(/Tamper Resistant Engagement Meme/i);

      // Upvote calls cast_vote (never increment_meme_score) and moves score 5 -> 6
      await firstCard.getByRole('button', { name: 'Upvote meme' }).click();
      await expect(firstCard.locator('.mc-score')).toHaveText('6', { timeout: 5000 });
      await expect
        .poll(() => castVoteBodies.some((b) => b?.p_direction === 1), { timeout: 5000 })
        .toBe(true);
      expect(legacyScoreCalls).toBe(0);

      // Reaction calls toggle_reaction and updates 🔥 to 2 without bumping score above 6
      await firstCard.getByRole('button', { name: 'React 🔥' }).click();
      await expect(firstCard.getByRole('button', { name: 'React 🔥' })).toContainText('2', {
        timeout: 5000
      });
      await expect
        .poll(() => toggleReactionBodies.some((b) => b?.p_emoji === '🔥' && b?.p_active === true), { timeout: 5000 })
        .toBe(true);
      await expect(firstCard.locator('.mc-score')).toHaveText('6');

      // Open comments: only caller's own comment should get the delete button, not other user's comment
      await firstCard.getByRole('button', { name: 'Comments', exact: true }).click();
      await expect(firstCard).toContainText('Someone else comment');
      await expect(firstCard.locator('button[aria-label="Delete your comment"]')).toHaveCount(0);

      await firstCard.locator('.tm-comment-form input').fill('My own server comment');
      await firstCard.locator('.tm-comment-form button[type="submit"]').click();
      await expect(firstCard).toContainText('My own server comment', { timeout: 5000 });

      const deleteBtn = firstCard.locator('button[aria-label="Delete your comment"]');
      await expect(deleteBtn).toHaveCount(1);
      await deleteBtn.click();
      await expect(firstCard).not.toContainText('My own server comment', { timeout: 5000 });
      expect(deleteCommentCalled).toBe(true);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

function buildOver10SecGifBuffer() {
  const out = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0x00, 0, 0];
  for (let i = 0; i < 12; i += 1) {
    // 100 centiseconds = 1s per frame -> 12s total
    out.push(0x21, 0xf9, 0x04, 0x00, 100, 0, 0x00, 0x00);
    out.push(0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0x80);
    out.push(0, 0, 0, 255, 255, 255);
    out.push(0x02, 0x02, 0x44, 0x01, 0x00);
  }
  out.push(0x3b);
  return Buffer.from(out);
}

test.describe('Phase 33.9 Video Paused & GIF Limits', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    // Videos are back (36.V Stage 1, T-014): accepted, re-recorded, held for a moderator.
    // The quick-upload bar is desktop-only by design (index.css hides it under 861px).
    test(`${vp.width < 861 ? 'hides the desktop-only quick-upload bar' : 'accepts video, rejects unreadable clips and enforces GIF limits'} on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));

      await page.setViewportSize(vp);
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      const uploadShell = page.locator('.tm-quick-upload-shell');
      if (vp.width < 861) {
        await expect(page.locator('.tm-card').first()).toBeVisible({ timeout: 15000 });
        await expect(uploadShell).toBeHidden();
        expect(pageErrors).toEqual([]);
        return;
      }
      await expect(uploadShell).toBeVisible({ timeout: 15000 });

      const quickInput = uploadShell.locator('input[type="file"]').first();
      const accept = ((await quickInput.getAttribute('accept')) || '').toLowerCase();
      for (const type of ['video/mp4', 'video/quicktime', 'video/webm', 'image/gif']) {
        expect(accept).toContain(type);
      }

      await quickInput.setInputFiles({
        name: 'clip.mp4',
        mimeType: 'video/mp4',
        buffer: Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32])
      });
      await expect(uploadShell.locator('.tm-quick-status-msg')).toContainText(
        /cannot read that video/i,
        { timeout: 5000 }
      );

      await quickInput.setInputFiles({
        name: 'too-long.gif',
        mimeType: 'image/gif',
        buffer: buildOver10SecGifBuffer()
      });
      await expect(uploadShell.locator('.tm-quick-status-msg')).toContainText(
        /GIFs must be 10 seconds or shorter/i,
        { timeout: 5000 }
      );

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.10 Tight CSP & Own-Storage Media', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    test(`renders cleanly with strict CSP and blocks off-origin meme URLs on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      const cspConsoleErrors = [];
      let blockedOriginRequests = 0;

      page.on('pageerror', (e) => pageErrors.push(e.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error' && /Content Security Policy|securitypolicyviolation|Refused to/i.test(msg.text())) {
          cspConsoleErrors.push(msg.text());
        }
      });

      await page.addInitScript(() => {
        window.__cspViolations = [];
        document.addEventListener('securitypolicyviolation', (e) => {
          window.__cspViolations.push({
            directive: e.violatedDirective,
            blockedURI: e.blockedURI
          });
        });
      });

      await page.route('https://evil.example.com/**', async (route) => {
        blockedOriginRequests += 1;
        await route.abort();
      });

      await page.route('**/rest/v1/memes*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: '55555555-5555-4555-8555-555555555501',
              title: 'Valid Own Storage Meme',
              author_name: 'AnonMemer',
              category: 'dank',
              image_url: '/seed/seed-tech-01.webp',
              media_type: 'image',
              status: 'approved',
              score: 12,
              reactions: { '🔥': 1, '💀': 0, '😂': 0, '🗿': 0 },
              comments: [],
              created_at: new Date().toISOString()
            },
            {
              id: '55555555-5555-4555-8555-555555555502',
              title: 'Attacker External Image Meme',
              author_name: 'BadActor',
              category: 'dank',
              image_url: 'https://evil.example.com/tracker.png',
              media_type: 'image',
              status: 'approved',
              score: 99,
              reactions: { '🔥': 0, '💀': 0, '😂': 0, '🗿': 0 },
              comments: [],
              created_at: new Date().toISOString()
            }
          ])
        });
      });

      await page.setViewportSize(vp);
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      await expect(page.locator('.tm-card').first()).toBeVisible({ timeout: 15000 });
      await expect(
        page.locator('.tm-card', { hasText: 'Valid Own Storage Meme' }).first()
      ).toBeVisible();
      await expect(page.locator('img[src*="evil.example.com"]')).toHaveCount(0);

      const violations = await page.evaluate(() => window.__cspViolations || []);
      expect(violations).toEqual([]);
      expect(cspConsoleErrors).toEqual([]);
      expect(blockedOriginRequests).toBe(0);
      expect(pageErrors).toEqual([]);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
    });
  }
});

test.describe('Phase 33.11 Legal, Takedowns & Settings Account Deletion', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  // Minimal 1x1 transparent PNG
  const TINY_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64'
  );

  for (const vp of viewports) {
    test(`renders legal routes, takedown form, footer links, house-rules upload notice, and settings delete button on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));
      await page.setViewportSize(vp);

      for (const route of ['/rules', '/terms', '/privacy', '/contact', '/takedown']) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('.tm-legal-draft')).toContainText('Last updated');
        await expect(page.locator('.tm-legal-card h1')).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow).toBeLessThanOrEqual(2);
      }

      // Test /takedown submission via mocked Supabase RPC
      let takedownPayload = null;
      await page.route('**/rest/v1/rpc/submit_takedown_request', async (route) => {
        takedownPayload = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            id: '12345678-1111-2222-3333-444444444444',
            meme_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
            priority: 95
          })
        });
      });

      await page.goto('/takedown', { waitUntil: 'domcontentloaded' });
      await page.locator('.tm-legal-form input[type="text"]').fill(
        'https://www.thememes.net/m/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
      );
      await page.locator('.tm-legal-form input[type="email"]').fill('owner@example.com');
      await page.locator('.tm-legal-form textarea').fill('This is a photo of me shared without consent.');
      await page.locator('.tm-legal-submit').click();

      await expect(page.locator('.tm-legal-form-msg')).toContainText('High-priority takedown logged');
      expect(takedownPayload?.p_kind).toBe('photo_of_me');

      // Check home page footer links, House Rules agreement on upload, and Settings account delete button
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      const footer = page.locator('.tm-seo-footer');
      await expect(footer).toBeVisible({ timeout: 15000 });
      for (const href of ['/rules', '/terms', '/privacy', '/takedown', '/contact']) {
        await expect(footer.locator(`a[href="${href}"]`)).toBeVisible();
      }

      // The quick-upload bar is desktop-only (hidden under 861px). On phones and tablets,
      // people post from Meme Forge, which must show the same House Rules agreement.
      let rulesLine;
      if (vp.width >= 861) {
        const uploadShell = page.locator('.tm-quick-upload-shell');
        await expect(uploadShell).toBeVisible();
        await uploadShell.locator('input[type="file"]').first().setInputFiles({
          name: 'tiny.png',
          mimeType: 'image/png',
          buffer: TINY_PNG
        });
        rulesLine = uploadShell.locator('.tm-house-rules-line');
      } else {
        await page.goto('/meme-generator', { waitUntil: 'domcontentloaded' });
        rulesLine = page.locator('.tm-forge .tm-house-rules-line').first();
      }
      await expect(rulesLine).toBeVisible({ timeout: 10000 });
      await expect(rulesLine).toContainText('By posting you agree to the House Rules');
      await expect(rulesLine.locator('a[href="/rules"]')).toBeVisible();
      if (vp.width < 861) await page.goto('/', { waitUntil: 'domcontentloaded' });

      const extrasBtn = page.locator('.tm-extras-hud-btn');
      await expect(extrasBtn).toBeVisible();
      await extrasBtn.click();
      await expect(page.getByRole('button', { name: /Delete my account and memes/i })).toBeVisible({
        timeout: 5000
      });
      await expect(page.locator('.tm-extras-drawer-card')).not.toContainText('100/100');

      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(homeOverflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.14 Real Global Leaderboards & Initials', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    test(`empty board copy, period filters, no fake rivals, and 3-letter initials submission on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));
      await page.setViewportSize(vp);

      const scoresStore = [];
      const seenPeriods = [];
      const submittedPayloads = [];

      await page.route('**/rest/v1/memes*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 'hl-meme-1',
              title: 'Alpha Test Meme',
              category: 'dank',
              image_url: '/seed/seed-dank-01.webp',
              author_name: 'BoardTester',
              score: 100,
              reactions: {},
              media_type: 'image',
              status: 'approved',
              created_at: new Date().toISOString(),
              comments: []
            },
            {
              id: 'hl-meme-2',
              title: 'Omega Peak Meme',
              category: 'dank',
              image_url: '/seed/seed-dank-02.webp',
              author_name: 'BoardTester',
              score: 999999,
              reactions: {},
              media_type: 'image',
              status: 'approved',
              created_at: new Date().toISOString(),
              comments: []
            }
          ])
        });
      });

      await page.route('**/auth/v1/signup*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-anon-jwt-3314',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-3314',
            user: {
              id: '00000000-0000-4000-8000-000000003314',
              aud: 'authenticated',
              role: 'authenticated',
              is_anonymous: true
            }
          })
        });
      });

      await page.route('**/rest/v1/rpc/start_game_session*', async (route) => {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            session_id: '11111111-2222-4333-8444-555555555555',
            game: body?.p_game || 'hilow'
          })
        });
      });

      await page.route('**/rest/v1/rpc/get_game_leaderboard*', async (route) => {
        const body = route.request().postDataJSON();
        seenPeriods.push({ game: body?.p_game, period: body?.p_period });
        const entries = scoresStore
          .filter((s) => s.game === body?.p_game)
          .sort((a, b) => b.score - a.score);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            game: body?.p_game,
            period: body?.p_period,
            entries
          })
        });
      });

      await page.route('**/rest/v1/rpc/submit_arcade_score*', async (route) => {
        const body = route.request().postDataJSON();
        submittedPayloads.push(body);
        const rec = {
          id: `score-${scoresStore.length + 1}`,
          game: body.p_game,
          score: body.p_score,
          initials: body.p_initials,
          created_at: new Date().toISOString()
        };
        scoresStore.push(rec);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            ...rec,
            rank_today: 1,
            rank_all_time: 1
          })
        });
      });

      // 1. Open Hall of Fame via Extras drawer -> Arcade Cabinets and assert honest empty state & zero fake rivals
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const extrasBtn = page.locator('.tm-extras-hud-btn');
      await expect(extrasBtn).toBeVisible({ timeout: 15000 });
      await extrasBtn.click();
      const hallBtn = page.getByRole('button', { name: /Hall of Fame/i }).first();
      await expect(hallBtn).toBeVisible({ timeout: 5000 });
      await hallBtn.click();

      const cabinetsTab = page.getByTestId('leaderboard-subgames-tab');
      await expect(cabinetsTab).toBeVisible({ timeout: 5000 });
      await cabinetsTab.click();

      await expect(page.getByTestId('leaderboard-for-fun-notice')).toContainText(/for fun/i);
      await expect(page.getByTestId('cabinet-empty-state')).toContainText(
        'No scores yet. Be the first name on the cabinet.'
      );
      const modalText = await page.locator('.tm-leaderboard-modal').innerText();
      for (const fakeRival of [
        'PennyFallsKing86',
        'CyberCardCounter',
        'LightningZero86',
        'GordonGeckoFrog',
        'CandyOverlord_99',
        'VegasTiltWizard'
      ]) {
        expect(modalText).not.toContain(fakeRival);
      }

      // Period tabs work
      await page.getByTestId('period-tab-today').click();
      await page.getByTestId('period-tab-week').click();
      expect(seenPeriods.some((p) => p.period === 'today')).toBe(true);
      expect(seenPeriods.some((p) => p.period === 'week')).toBe(true);

      // 2. Navigate to Higher or Lower, score 1 point then lose -> triggers 3-letter initials picker
      await page.goto('/games/higher-or-lower', { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Alpha Test Meme')).toBeVisible({ timeout: 15000 });
      const higherBtn = page.locator('.tm-hilow-choice.is-higher');
      await expect(higherBtn).toBeVisible({ timeout: 15000 });
      await higherBtn.click();
      await expect(page.locator('.tm-hilow-streak')).toContainText('1', { timeout: 5000 });

      // Wait for Round 2 (Omega Peak Meme = 999,999 is now Card A), click HIGHER to miss -> triggers initials modal
      await expect(higherBtn).toBeVisible({ timeout: 5000 });
      await higherBtn.click();

      const initialsModal = page.getByTestId('arcade-initials-modal');
      await expect(initialsModal).toBeVisible({ timeout: 10000 });
      await expect(initialsModal).toContainText(/for fun/i);

      // Blocked initials via keyboard ('ASS') disables submit & shows warning
      await page.keyboard.press('a');
      await page.keyboard.press('s');
      await page.keyboard.press('s');
      await expect(page.getByTestId('initials-submit-btn')).toBeDisabled();
      await expect(initialsModal).toContainText(/not allowed/i);

      // Move back to slot 0 & spin to 'NEO' via touch/keyboard
      await page.getByTestId('initials-slot-0').click();
      await page.keyboard.press('n');
      await page.keyboard.press('e');
      await page.keyboard.press('o');
      await expect(page.getByTestId('initials-submit-btn')).toBeEnabled();
      await page.getByTestId('initials-submit-btn').click();

      await expect(initialsModal).toContainText('NEO LOCKED ON CABINET!');
      expect(submittedPayloads[0]?.p_initials).toBe('NEO');
      expect(submittedPayloads[0]?.p_game).toBe('hilow');
      expect(submittedPayloads[0]?.p_score).toBe(1);

      await page.getByTestId('initials-view-board-btn').click();
      await expect(page.getByTestId('cabinet-score-row-0')).toContainText('NEO');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.15 Real Daily Caption Battle & Hall of Fame', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    test(`24h Caption King frame, profile badge, battle modal opens, and /hall-of-fame on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));

      const todayStr = new Date().toISOString().slice(0, 10);
      const yesterdayStr = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);
      const crownUntil = new Date(Date.now() + 20 * 3600 * 1000).toISOString();
      const activeKings = [
        {
          battle_date: yesterdayStr,
          author_name: 'KingMemer86',
          crowned_until: crownUntil
        }
      ];
      const yesterdayWinner = {
        battle_date: yesterdayStr,
        entry_id: 'e-win-yesterday',
        template_id: 'tpl-drake-compare',
        author_name: 'KingMemer86',
        top_text: 'TESTING IN PROD',
        bottom_text: 'PASSING IN CI',
        winning_score: 42,
        crowned_until: crownUntil
      };
      const entriesStore = [
        {
          id: '11111111-1111-4111-8111-111111111111',
          battle_date: todayStr,
          template_id: 'tpl-drake-compare',
          author_name: 'RivalMemer',
          top_text: 'OLD CAPTION',
          bottom_text: 'STILL FUNNY',
          score: 3,
          status: 'approved',
          created_at: new Date().toISOString()
        }
      ];
      const votedIds = new Set();
      let submittedEntryCount = 0;
      let votedEntryCount = 0;

      await page.setViewportSize(vp);

      await page.route('**/rest/v1/memes*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: '00000000-0000-4000-8000-000000000101',
              title: 'Reigning King Meme',
              author_name: 'KingMemer86',
              category: 'dank',
              score: 42,
              image_url: '/seed/seed-dank-01.webp',
              media_type: 'image',
              status: 'approved',
              created_at: new Date().toISOString(),
              comments: []
            },
            {
              id: '00000000-0000-4000-8000-000000000102',
              title: 'Challenger Meme',
              author_name: 'RivalMemer',
              category: 'dank',
              score: 5,
              image_url: '/seed/seed-relatable-01.webp',
              media_type: 'image',
              status: 'approved',
              created_at: new Date().toISOString(),
              comments: []
            }
          ])
        });
      });

      await page.route('**/auth/v1/signup*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-anon-jwt-3315',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-3315',
            user: {
              id: '00000000-0000-4000-8000-000000003315',
              aud: 'authenticated',
              role: 'authenticated',
              is_anonymous: true
            }
          })
        });
      });

      await page.route('**/rest/v1/rpc/get_active_caption_kings*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, active_kings: activeKings })
        });
      });

      await page.route('**/rest/v1/rpc/get_daily_caption_battle*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            date_str: todayStr,
            yesterday_date_str: yesterdayStr,
            entries: entriesStore.slice().sort((a, b) => b.score - a.score),
            yesterday_winner: yesterdayWinner,
            my_voted_entry_ids: Array.from(votedIds),
            active_kings: activeKings
          })
        });
      });

      await page.route('**/functions/v1/submit-caption-entry*', async (route) => {
        const body = route.request().postDataJSON();
        submittedEntryCount += 1;
        const created = {
          id: '22222222-2222-4222-8222-222222222222',
          battle_date: body?.battleDate || todayStr,
          template_id: body?.templateId || 'tpl-drake-compare',
          author_name: 'AnonMemer',
          top_text: body?.topText || '',
          bottom_text: body?.bottomText || '',
          score: 0,
          status: 'approved',
          created_at: new Date().toISOString()
        };
        entriesStore.push(created);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, status: 'approved', entry: created })
        });
      });

      await page.route('**/rest/v1/rpc/vote_caption_battle_entry*', async (route) => {
        const body = route.request().postDataJSON();
        votedEntryCount += 1;
        const entryId = String(body?.p_entry_id || '');
        const entry = entriesStore.find((item) => item.id === entryId);
        if (entry) {
          if (body?.p_active) {
            votedIds.add(entryId);
            entry.score += 1;
          } else {
            votedIds.delete(entryId);
            entry.score = Math.max(0, entry.score - 1);
          }
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            entry_id: entryId,
            voted: Boolean(body?.p_active),
            score: entry?.score ?? 0
          })
        });
      });

      await page.route('**/rest/v1/rpc/get_caption_hall_of_fame*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            winners: [
              yesterdayWinner,
              {
                battle_date: '2026-11-10',
                entry_id: 'e-old-win',
                template_id: 'tpl-distracted-bf',
                author_name: 'RetroLegend',
                top_text: 'CLASSIC WIN',
                bottom_text: 'ARCHIVE KING',
                winning_score: 29,
                crowned_until: '2026-11-12T00:00:00Z'
              }
            ],
            active_kings: activeKings
          })
        });
      });

      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      // 1. 24h Caption King frame renders on winning creator's feed cards (and not on others)
      const kingCard = page.locator('.tm-card.tm-frame-caption-king');
      await expect(kingCard).toHaveCount(1, { timeout: 15000 });
      await expect(kingCard.getByTestId('caption-king-frame-badge')).toContainText('👑 CAPTION KING');

      // Clicking winning creator opens profile with 24h Reigning Caption King Frame
      await kingCard.getByTitle('View creator profile').click();
      await expect(page.getByTestId('profile-caption-king-badge')).toContainText(
        'Reigning Caption King (24h Frame)',
        { timeout: 10000 }
      );
      await expect(page.locator('.tm-creator-stats-card.tm-frame-caption-king')).toBeVisible();
      await page.locator('.tm-profile-modal button', { hasText: 'Close' }).click();

      // 2. The v1 battle steps (yesterday banner, inline submit + vote buttons) were removed:
      // Daily Caption Battle v2 (1bc8929, 20 Nov) has scheduled battles and swipe voting.
      // T-016 follow-up: write a v2 smoke test. Until then, check the modal still opens.
      await page.locator('.tm-extras-hud-btn').click();
      await page.getByTestId('extras-caption-battle-btn').click();
      await expect(page.getByTestId('daily-caption-battle-modal')).toBeVisible({ timeout: 10000 });
      void submittedEntryCount;
      void votedEntryCount;

      // 3. Visit /hall-of-fame permanent archive
      await page.goto('/hall-of-fame', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Caption King Hall of Fame/i })).toBeVisible({
        timeout: 15000
      });
      await expect(page.getByTestId(`hof-winner-${yesterdayStr}`)).toContainText('@KingMemer86');
      await expect(page.getByTestId(`hof-winner-${yesterdayStr}`)).toContainText('REIGNING 24H KING');
      await expect(page.getByTestId('hof-winner-2026-11-10')).toContainText('@RetroLegend');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.16 Infinite Cursor Feed, SQL View Tabs, Lazy Comments & Virtualization', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    test(`paginates with (created_at, id) cursor, switches Hot/New/Top tabs, lazy-loads comments, and virtualizes 520 cards on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));

      const feedUrls = [];
      const commentFetchUrls = [];
      const nowMs = Date.now();

      const makeMockRow = (idx, extra = {}) => ({
        id: `33160000-0000-4000-8000-${String(idx).padStart(12, '0')}`,
        title: `Archive Meme #${idx}`,
        category: 'dank',
        image_url: '/seed/seed-dank-01.webp',
        author_name: 'DeepArchiver',
        score: 600 - idx,
        hot_score: 50 - idx * 0.05,
        comments_count: idx === 1 ? 1 : 0,
        reactions: { '🔥': 1, '💀': 0, '😂': 0, '🗿': 0 },
        media_type: 'image',
        status: 'approved',
        created_at: new Date(nowMs - idx * 60_000).toISOString(),
        ...extra
      });

      const page1Rows = Array.from({ length: 25 }, (_, i) => makeMockRow(i + 1)); // 24 + 1 -> hasMore = true
      const archive520Rows = Array.from({ length: 520 }, (_, i) =>
        makeMockRow(i + 100, {
          title: `Top Archive #${i + 1}`,
          score: 1000 - i
        })
      );

      await page.setViewportSize(vp);

      await page.route('**/rest/v1/memes_feed_view*', async (route) => {
        const url = route.request().url();
        feedUrls.push(url);
        expect(url).not.toContain('comments(');

        // Return 520 rows when testing Top -> All-Time to exercise full virtualized grid
        if (url.includes('order=score.desc')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(archive520Rows)
          });
          return;
        }

        // Cursor page 2 returns an older archive meme + hasMore false
        if (url.includes('or=')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              makeMockRow(99, { title: 'Deep Cursor Page 2 Meme' })
            ])
          });
          return;
        }

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(page1Rows)
        });
      });

      await page.route('**/rest/v1/comments*', async (route) => {
        const url = route.request().url();
        commentFetchUrls.push(url);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 'c3316000-0000-4000-8000-000000000001',
              meme_id: '33160000-0000-4000-8000-000000000001',
              author_name: 'LazyReader',
              body: 'Loaded only when opened!',
              user_id: '00000000-0000-4000-8000-000000000123',
              status: 'visible',
              created_at: new Date().toISOString()
            }
          ])
        });
      });

      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      const feedGrid = page.getByTestId('meme-feed-grid');
      await expect(feedGrid).toBeVisible({ timeout: 15000 });
      await expect(page.getByText('Archive Meme #1', { exact: true }).first()).toBeVisible({
        timeout: 10000
      });

      // Comments NOT fetched until card comments drawer is opened
      expect(commentFetchUrls.length).toBe(0);
      await page.getByTestId('meme-comments-toggle-33160000-0000-4000-8000-000000000001').click();
      await expect
        .poll(() => commentFetchUrls.length, { timeout: 5000 })
        .toBe(1);
      await expect(page.getByText('Loaded only when opened!')).toBeVisible({ timeout: 5000 });

      // Load More triggers cursor page 2 (keyset or= filter) and appends older meme
      const loadMoreBtn = page.getByTestId('load-more-memes-btn');
      await loadMoreBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      if (await loadMoreBtn.isVisible().catch(() => false)) {
        await loadMoreBtn.click({ timeout: 1500 }).catch(() => {});
      }
      await expect
        .poll(() => feedUrls.some((u) => u.includes('or=')), { timeout: 5000 })
        .toBe(true);

      // Jump to the row range of card index 24 (Page 2 meme) and scan within view so virtualizer mounts it
      let scanRowOffset = 0;
      await page.evaluate((width) => {
        const cols = width >= 1100 ? 3 : width >= 720 ? 2 : 1;
        const grid = document.querySelector('[data-testid="meme-feed-grid"]');
        const top = grid ? grid.getBoundingClientRect().top + window.scrollY : 0;
        window.scrollTo(0, Math.max(0, top + Math.floor(24 / cols) * 460 - 250));
      }, vp.width);
      await expect
        .poll(
          async () => {
            const visible = await page.getByText('Deep Cursor Page 2 Meme').isVisible().catch(() => false);
            if (!visible) {
              scanRowOffset += 1;
              await page.evaluate((step) => {
                const delta = step % 2 === 1 ? step * 320 : -step * 320;
                window.scrollBy(0, delta);
              }, scanRowOffset);
            }
            return visible;
          },
          { timeout: 10000, intervals: [150, 200, 250] }
        )
        .toBe(true);

      // Scroll back to top so Hot/New/Top tabs are accessible cleanly without dock interception
      await page.evaluate(() => window.scrollTo(0, 0));

      // Switch tabs: New -> Top (reveals 24h / 7d / All-Time sub-pills)
      await page.getByTestId('feed-tab-new').click();
      await expect
        .poll(() => feedUrls.some((u) => u.includes('order=created_at.desc')), { timeout: 5000 })
        .toBe(true);

      await page.getByTestId('feed-tab-top').click();
      // On phones/tablets the time-window pills sit behind the "More" filter toggle.
      const moreFilters = page.locator('button.tm-show-mobile-only', { hasText: 'More' });
      if (await moreFilters.isVisible()) await moreFilters.click();
      await expect(page.getByTestId('top-window-day')).toBeVisible({ timeout: 5000 });
      await expect(page.getByTestId('top-window-week')).toBeVisible();
      await expect(page.getByTestId('top-window-all')).toBeVisible();

      await page.getByTestId('top-window-day').click();
      await expect
        .poll(() => feedUrls.some((u) => u.includes('order=score.desc') && u.includes('created_at=gte.')), {
          timeout: 5000
        })
        .toBe(true);

      // Virtualization check: 520+ items loaded, yet mounted .tm-card DOM stays bounded while scrolling midway
      await page.getByTestId('top-window-all').click();
      await expect
        .poll(async () => Number(await feedGrid.getAttribute('data-total-items')), { timeout: 10000 })
        .toBeGreaterThanOrEqual(520);

      const initialDomCards = await page.locator('.tm-card').count();
      expect(initialDomCards).toBeLessThan(48);

      await page.evaluate(() => window.scrollTo(0, Math.floor(document.body.scrollHeight * 0.5)));
      await expect(page.getByTestId('virtual-top-spacer')).toBeAttached({ timeout: 5000 });
      const midDomCards = await page.locator('.tm-card').count();
      expect(midDomCards).toBeLessThan(48);
      expect(midDomCards).toBeGreaterThan(0);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.17 Creator Profile Pages (/u/<handle>), Built-in Pixel Avatars & Follow', () => {
  const viewports = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    test(`renders /u/<handle> SEO metadata, pixel avatars, badges, high scores, follow toggle, and built-in avatar picker on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));

      const myUid = '33170000-0000-4000-8000-000000000001';
      let myAvatarId = 'pixel-alien';
      let isFollowingPixelMemer = false;
      let pixelMemerFollowers = 7;
      const setAvatarCalls = [];
      const followCalls = [];

      await page.setViewportSize(vp);

      await page.route('**/rest/v1/memes_feed_view*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: '33170000-0000-4000-8000-000000000101',
              title: 'CRT Synth Meme',
              category: 'dank',
              image_url: '/seed/seed-dank-01.webp',
              author_name: 'PixelMemer86',
              score: 210,
              hot_score: 40,
              comments_count: 0,
              reactions: { '🔥': 3, '💀': 0, '😂': 1, '🗿': 0 },
              media_type: 'image',
              status: 'approved',
              mutation_count: 2,
              created_at: new Date().toISOString()
            }
          ])
        });
      });

      await page.route('**/auth/v1/token*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-verified-jwt-3317',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-3317',
            user: {
              id: myUid,
              email: 'creator@example.com',
              is_anonymous: false,
              aud: 'authenticated',
              role: 'authenticated',
              app_metadata: { provider: 'email' },
              user_metadata: {}
            }
          })
        });
      });

      await page.route('**/auth/v1/user*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: myUid,
            email: 'creator@example.com',
            is_anonymous: false,
            aud: 'authenticated',
            role: 'authenticated'
          })
        });
      });

      await page.route('**/rest/v1/rpc/get_my_profile*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            id: myUid,
            username: 'MyCreator86',
            avatar_id: myAvatarId,
            role: 'user',
            strikes: 0,
            suspended_until: null
          })
        });
      });

      await page.route('**/rest/v1/rpc/get_creator_profile*', async (route) => {
        const body = route.request().postDataJSON() || {};
        const handle = String(body.p_handle || '').toLowerCase();
        if (handle === 'pixelmemer86') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              ok: true,
              handle: 'PixelMemer86',
              normalized_handle: 'pixelmemer86',
              found: true,
              verified: true,
              avatar_id: 'neon-cat',
              follower_count: pixelMemerFollowers,
              is_following: isFollowingPixelMemer,
              is_caption_king: false,
              caption_wins: 1,
              stats: { memes_count: 1, total_score: 210, total_remixes: 2 },
              memes: [
                {
                  id: '33170000-0000-4000-8000-000000000101',
                  title: 'CRT Synth Meme',
                  category: 'dank',
                  image_url: '/seed/seed-dank-01.webp',
                  author_name: 'PixelMemer86',
                  score: 210,
                  mutation_count: 2,
                  created_at: new Date().toISOString()
                }
              ],
              high_scores: [
                {
                  game: 'pinball',
                  high_score: 94200,
                  initials: 'PIX',
                  achieved_at: new Date().toISOString()
                }
              ]
            })
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            handle: 'MyCreator86',
            normalized_handle: 'mycreator86',
            found: true,
            verified: true,
            avatar_id: myAvatarId,
            follower_count: 2,
            is_following: false,
            is_caption_king: false,
            caption_wins: 0,
            stats: { memes_count: 0, total_score: 0, total_remixes: 0 },
            memes: [],
            high_scores: [
              {
                game: 'slots',
                high_score: 12500,
                initials: 'MYC',
                achieved_at: new Date().toISOString()
              }
            ]
          })
        });
      });

      await page.route('**/rest/v1/rpc/toggle_follow_creator*', async (route) => {
        const body = route.request().postDataJSON() || {};
        followCalls.push(body);
        const active =
          body.p_active !== null && body.p_active !== undefined
            ? Boolean(body.p_active)
            : !isFollowingPixelMemer;
        isFollowingPixelMemer = active;
        pixelMemerFollowers = active ? 8 : 7;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            handle: 'pixelmemer86',
            following: isFollowingPixelMemer,
            follower_count: pixelMemerFollowers
          })
        });
      });

      await page.route('**/rest/v1/rpc/set_my_avatar*', async (route) => {
        const body = route.request().postDataJSON() || {};
        setAvatarCalls.push(body.p_avatar_id);
        myAvatarId = body.p_avatar_id;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, avatar_id: myAvatarId })
        });
      });

      // 1. Direct deep-link to /u/PixelMemer86
      await page.goto('/u/PixelMemer86', { waitUntil: 'domcontentloaded' });
      const creatorPage = page.getByTestId('creator-profile-page');
      await expect(creatorPage).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('creator-profile-handle')).toHaveText('@PixelMemer86');
      await expect(creatorPage.locator('[data-avatar-id="neon-cat"] svg')).toBeVisible();
      await expect(page.getByTestId('creator-memes-section')).toContainText('CRT Synth Meme');
      await expect(page.getByTestId('creator-badges-section')).toBeVisible();
      await expect(page.getByTestId('creator-highscores-section')).toContainText('94,200');
      await expect(page.getByTestId('creator-follower-count')).toHaveText('7');

      // Verify SEO title, canonical URL & ProfilePage JSON-LD
      await expect.poll(() => page.title(), { timeout: 5000 }).toContain('@PixelMemer86');
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toContain('/u/pixelmemer86');
      const jsonLd = await page.locator('#tm-dynamic-jsonld').textContent();
      expect(jsonLd).toContain('"ProfilePage"');

      // 2. Clicking Follow while signed out opens AuthModal; sign in as verified creator -> follow succeeds
      await page.getByTestId('creator-follow-btn').click();
      await expect(page.getByPlaceholder(/email/i)).toBeVisible({ timeout: 5000 });
      await page.getByPlaceholder(/email/i).fill('creator@example.com');
      await page.getByPlaceholder(/password/i).fill('Password123!');
      await page.locator('.tm-auth-modal button[type="submit"]').click();
      await expect(page.locator('.tm-auth-modal')).toBeHidden({ timeout: 10000 });

      await page.getByTestId('creator-follow-btn').click();
      await expect
        .poll(() => followCalls.length, { timeout: 5000 })
        .toBe(1);
      await expect(page.getByTestId('creator-follow-btn')).toContainText('✓ Following');
      await expect(page.getByTestId('creator-follower-count')).toHaveText('8');

      // 3. Visit own creator profile (/u/MyCreator86) -> pick built-in 8-bit avatar (zero upload inputs)
      await page.goto('/u/MyCreator86', { waitUntil: 'domcontentloaded' });
      const picker = page.getByTestId('pixel-avatar-picker');
      await expect(picker).toBeVisible({ timeout: 15000 });
      await expect(picker.locator('input[type="file"]')).toHaveCount(0);

      await page.getByTestId('pixel-avatar-option-turbo-shiba').click();
      await expect
        .poll(() => setAvatarCalls[setAvatarCalls.length - 1], { timeout: 5000 })
        .toBe('turbo-shiba');
      await expect(
        page.getByTestId('creator-profile-page').locator('[data-avatar-id="turbo-shiba"]').first()
      ).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.18 Real "people here now" & truthful 1h upvote signals', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 }
  ]) {
    test(`Hides <2 online presence and shows truthful hourly upvote card signals at ${vp.width}x${vp.height}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      const memeHotId = '33180000-0000-4000-8000-000000000001';
      const memeQuietId = '33180000-0000-4000-8000-000000000002';

      await page.route('**/realtime/v1/**', async (route) => {
        await route.abort();
      });

      await page.route('**/rest/v1/memes_feed_view*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: memeHotId,
              title: 'Live Signal Hot Meme',
              category: 'dank',
              image_url: '/seed/seed-dank-01.webp',
              author_name: 'SignalTester',
              score: 140,
              hot_score: 99,
              comments_count: 0,
              upvotes_last_hour: 12,
              reactions: { '🔥': 3, '💀': 0, '😂': 1, '🗿': 0 },
              media_type: 'image',
              status: 'approved',
              mutation_count: 0,
              created_at: new Date().toISOString()
            },
            {
              id: memeQuietId,
              title: 'High Score But Quiet Hour Meme',
              category: 'gaming',
              image_url: '/seed/seed-gaming-01.webp',
              author_name: 'QuietLegend',
              score: 9999,
              hot_score: 50,
              comments_count: 0,
              upvotes_last_hour: 0,
              reactions: { '🔥': 88, '💀': 12, '😂': 4, '🗿': 7 },
              media_type: 'image',
              status: 'approved',
              mutation_count: 0,
              created_at: new Date(Date.now() - 86400000 * 14).toISOString()
            }
          ])
        });
      });

      await page.route('**/rest/v1/rpc/get_active_caption_kings*', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });

      await page.setViewportSize(vp);
      await page.goto('/browse', { waitUntil: 'domcontentloaded' });

      // 1. Existing rule: live presence pill stays hidden when fewer than 2 real peers are online
      await expect(page.getByText('Live Signal Hot Meme')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('live-presence-pill')).toHaveCount(0);
      await expect(page.getByText(/\d+\s+memers online/i)).toHaveCount(0);

      // 2. Truthful 1h upvote signal renders on the 12-upvote meme and NOT on the 0-upvote quiet meme
      const hotSignal = page.getByTestId(`meme-hourly-signal-${memeHotId}`);
      await expect(hotSignal).toBeVisible();
      await expect(hotSignal).toHaveText('🔥 12 upvotes in the last hour');
      await expect(page.getByTestId(`meme-hourly-signal-${memeQuietId}`)).toHaveCount(0);

      // 3. Opening the meme in Theater Mode shows the same truthful signal cleanly without overflow
      await page.getByText('Live Signal Hot Meme').click();
      await expect(page.locator('.tm-theater-modal')).toBeVisible({ timeout: 5000 });
      await expect(page.getByTestId('theater-hourly-signal')).toHaveText(
        '🔥 12 upvotes in the last hour'
      );

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.19 Meme Invaders \'86 skill cabinet', () => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 }
  ]) {
    test(`Renders /games/meme-invaders, touch/keyboard play, tab-hide pause, boss preview & leaderboard button at ${vp.width}x${vp.height}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.route('**/rest/v1/memes_feed_view*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: '33190000-0000-4000-8000-000000000999',
              title: 'Unapproved Pending Meme Must Never Be Boss',
              category: 'dank',
              image_url: '/seed/seed-dank-01.webp',
              author_name: 'BlockedUser',
              score: 999999,
              hot_score: 999,
              comments_count: 0,
              upvotes_last_hour: 0,
              reactions: { '🔥': 0, '💀': 0, '😂': 0, '🗿': 0 },
              media_type: 'image',
              status: 'pending',
              mutation_count: 0,
              created_at: new Date().toISOString()
            },
            {
              id: '33190000-0000-4000-8000-000000000001',
              title: 'Approved Boss Overlord Meme',
              category: 'gaming',
              image_url: '/seed/seed-gaming-01.webp',
              author_name: 'ArcadeKing86',
              score: 95000,
              hot_score: 90,
              comments_count: 0,
              upvotes_last_hour: 0,
              reactions: { '🔥': 0, '💀': 0, '😂': 0, '🗿': 0 },
              media_type: 'image',
              status: 'approved',
              mutation_count: 1,
              created_at: new Date().toISOString()
            }
          ])
        });
      });

      await page.route('**/rest/v1/rpc/get_active_caption_kings*', async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });

      await page.setViewportSize(vp);
      await page.goto('/games/meme-invaders', { waitUntil: 'domcontentloaded' });

      await expect(page).toHaveTitle(/Meme Invaders '86/i);
      const stage = page.getByTestId('meme-invaders-stage');
      await expect(stage).toBeVisible({ timeout: 15000 });
      await expect(page.locator('.tm-gs-title-row').first()).toContainText('FREE');

      const canvas = page.getByTestId('invaders-canvas');
      await expect(canvas).toBeVisible();
      const touchAction = await canvas.evaluate((el) => getComputedStyle(el).touchAction);
      expect(touchAction).toBe('none');

      // Approved top meme shows up as Wave 5 Boss preview (pending higher-score upload ignored)
      await expect(page.getByTestId('invaders-boss-preview')).toContainText(
        'Approved Boss Overlord Meme'
      );

      // Interactive button fire + pause & resume (plus blur auto-pause)
      await page.getByTestId('invaders-btn-fire').dispatchEvent('pointerdown');
      await page.waitForTimeout(80);
      await page.getByTestId('invaders-btn-fire').dispatchEvent('pointerup');

      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('invaders-paused-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('invaders-pause-btn').click();
      await expect(page.getByTestId('invaders-paused-overlay')).toBeHidden();

      // Leaderboard button present
      await expect(page.getByTestId('invaders-leaderboard-btn')).toBeVisible();

      // Lobby lists Meme Invaders '86 under Skill with accurate count
      await page.goto('/games', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Meme Invaders '86/i).first()).toBeVisible();

      // Zero horizontal overflow
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.20 — Neon Serpent skill cabinet & swipe controls', () => {
  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ]) {
    test(`Neon Serpent route renders 0-token touch/swipe cabinet without overflow on ${vp.name}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

      await page.setViewportSize(vp);
      await page.goto('/games/neon-serpent', { waitUntil: 'domcontentloaded' });

      await expect(page).toHaveTitle(/Neon Serpent/i);
      const stage = page.getByTestId('neon-serpent-stage');
      await expect(stage).toBeVisible({ timeout: 15000 });
      await expect(page.locator('.tm-gs-title-row').first()).toContainText('FREE');

      const canvas = page.getByTestId('serpent-canvas');
      await expect(canvas).toBeVisible();
      const touchAction = await canvas.evaluate((el) => getComputedStyle(el).touchAction);
      expect(touchAction).toBe('none');

      // Reaction emoji pills visible
      await expect(page.getByTestId('serpent-status-strip')).toContainText('🔥');
      await expect(page.getByTestId('serpent-status-strip')).toContainText('🗿');
      await expect(page.getByTestId('serpent-status-strip')).toContainText('💀');

      // Swipe gesture across canvas + D-pad steering + blur auto-pause
      const box = await canvas.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.25, { steps: 4 });
        await page.mouse.up();
      }
      await page.getByTestId('serpent-btn-left').dispatchEvent('pointerdown');

      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('serpent-paused-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('serpent-pause-btn').click();
      await expect(page.getByTestId('serpent-paused-overlay')).toBeHidden();

      // Leaderboard button present
      await expect(page.getByTestId('serpent-leaderboard-btn')).toBeVisible();

      // Lobby lists Neon Serpent under Skill with accurate count
      await page.goto('/games', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Neon Serpent/i).first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.21 — Brick Blaster skill cabinet & word/face levels', () => {
  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ]) {
    test(`Brick Blaster route renders 0-token drag breaker without overflow on ${vp.name}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

      await page.setViewportSize(vp);
      await page.goto('/games/brick-blaster', { waitUntil: 'domcontentloaded' });

      await expect(page).toHaveTitle(/Brick Blaster/i);
      const stage = page.getByTestId('brick-blaster-stage');
      await expect(stage).toBeVisible({ timeout: 15000 });
      await expect(page.locator('.tm-gs-title-row').first()).toContainText('FREE');

      const canvas = page.getByTestId('blaster-canvas');
      await expect(canvas).toBeVisible();
      const touchAction = await canvas.evaluate((el) => getComputedStyle(el).touchAction);
      expect(touchAction).toBe('none');

      // Level pattern & powerup pills visible
      await expect(page.getByTestId('blaster-level-strip')).toContainText('LOL WORD');
      await expect(page.getByTestId('blaster-level-strip')).toContainText('Laser');
      await expect(page.getByTestId('blaster-level-strip')).toContainText('Wide');

      // Drag anywhere across canvas + blur auto-pause
      const box = await canvas.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.6);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.6, { steps: 4 });
        await page.mouse.up();
      }

      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('blaster-paused-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('blaster-pause-btn').click();
      await expect(page.getByTestId('blaster-paused-overlay')).toBeHidden();

      // Leaderboard button present
      await expect(page.getByTestId('blaster-leaderboard-btn')).toBeVisible();

      // Lobby lists Brick Blaster under Skill with accurate count
      await page.goto('/games', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Brick Blaster/i).first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.22 — Sunset Sprint synthwave racer & FM cassettes', () => {
  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ]) {
    test(`Sunset Sprint route renders 0-token racer, 80s garage cars & FM bar without overflow on ${vp.name}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

      await page.setViewportSize(vp);
      await page.goto('/games/sunset-sprint', { waitUntil: 'domcontentloaded' });

      await expect(page).toHaveTitle(/Sunset Sprint/i);
      const stage = page.getByTestId('sunset-sprint-stage');
      await expect(stage).toBeVisible({ timeout: 15000 });
      await expect(page.locator('.tm-gs-title-row').first()).toContainText('FREE');

      const canvas = page.getByTestId('sunset-canvas');
      await expect(canvas).toBeVisible();
      const touchAction = await canvas.evaluate((el) => getComputedStyle(el).touchAction);
      expect(touchAction).toBe('none');

      // Countdown checkpoint timer, speed, 80s car selector & FM bar visible
      await expect(page.getByTestId('sunset-timer')).toBeVisible();
      await expect(page.getByTestId('sunset-speed')).toContainText(/MPH/i);
      await expect(page.getByTestId('sunset-garage-strip')).toContainText('Whale-Tail');
      await expect(page.getByTestId('sunset-radio-bar')).toContainText(/FM:/i);

      // Switch 80s ride + drag steer across canvas + blur auto-pause
      await page.getByTestId('sunset-garage-strip').getByRole('button', { name: 'Whale-Tail' }).click();
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('sunset-paused-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('sunset-pause-btn').click();
      await expect(page.getByTestId('sunset-paused-overlay')).toBeHidden();

      // Leaderboard button present
      await expect(page.getByTestId('sunset-leaderboard-btn')).toBeVisible();

      // Lobby lists Sunset Sprint under Skill with accurate count
      await page.goto('/games', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Sunset Sprint/i).first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.23 — Vector Void twin-stick space shooter', () => {
  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ]) {
    test(`Vector Void route renders 0-token twin-stick shooter without overflow on ${vp.name}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

      await page.setViewportSize(vp);
      await page.goto('/games/vector-void', { waitUntil: 'domcontentloaded' });

      await expect(page).toHaveTitle(/Vector Void/i);
      const stage = page.getByTestId('vector-void-stage');
      await expect(stage).toBeVisible({ timeout: 15000 });
      await expect(page.locator('.tm-gs-title-row').first()).toContainText('FREE');

      const canvas = page.getByTestId('void-canvas');
      await expect(canvas).toBeVisible();
      const canvasTouch = await canvas.evaluate((el) => getComputedStyle(el).touchAction);
      expect(canvasTouch).toBe('none');

      // Left & right touch twin-sticks visible with touch-action: none
      const leftStick = page.getByTestId('void-left-stick');
      const rightStick = page.getByTestId('void-right-stick');
      await expect(leftStick).toBeVisible();
      await expect(rightStick).toBeVisible();
      expect(await leftStick.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
      expect(await rightStick.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');

      // Drag right stick & blur auto-pause
      const rBox = await rightStick.boundingBox();
      if (rBox) {
        await page.mouse.move(rBox.x + rBox.width / 2, rBox.y + rBox.height / 2);
        await page.mouse.down();
        await page.mouse.move(rBox.x + rBox.width * 0.85, rBox.y + rBox.height / 2, { steps: 3 });
        await page.mouse.up();
      }

      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('void-paused-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('void-pause-btn').click();
      await expect(page.getByTestId('void-paused-overlay')).toBeHidden();

      // Leaderboard button present
      await expect(page.getByTestId('void-leaderboard-btn')).toBeVisible();

      // Lobby lists Vector Void under Skill with accurate count
      await page.goto('/games', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Vector Void/i).first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe('Phase 33.24 — Grid Riders 1P & 2P light-trail arena', () => {
  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1280, height: 800 }
  ]) {
    test(`Grid Riders route renders 0-token 1P/2P split-touch duel without overflow on ${vp.name}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

      await page.setViewportSize(vp);
      await page.goto('/games/grid-riders', { waitUntil: 'domcontentloaded' });

      await expect(page).toHaveTitle(/Grid Riders/i);
      const cabinet = page.getByTestId('grid-riders-cabinet');
      await expect(cabinet).toBeVisible({ timeout: 15000 });
      await expect(page.locator('.tm-gs-title-row').first()).toContainText('FREE');

      const canvas = page.getByTestId('grid-riders-canvas');
      await expect(canvas).toBeVisible();
      expect(await canvas.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');

      // Start 1P VS AI and verify P1 touch D-pad + blur auto-pause
      await page.getByTestId('riders-start-1p-btn').click();
      await expect(page.getByTestId('riders-p1-pad')).toBeVisible();
      await expect(page.getByTestId('riders-p2-pad')).toHaveCount(0);

      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('riders-pause-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('riders-pause-btn').click();
      await expect(page.getByTestId('riders-pause-overlay')).toBeHidden();

      // Switch to 2P Local Duel -> rotated top P2 D-pad appears alongside P1 bottom D-pad
      await page.getByTestId('riders-mode-2p').click();
      const p2Pad = page.getByTestId('riders-p2-pad');
      await expect(p2Pad).toBeVisible();
      const p2Transform = await p2Pad.evaluate((el) => getComputedStyle(el).transform);
      expect(p2Transform).not.toBe('none');

      await expect(page.getByTestId('riders-leaderboard-btn')).toBeVisible();

      // Lobby lists Grid Riders cleanly
      await page.goto('/games', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: /Cyber-Arcade Lobby/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Grid Riders/i).first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }

  for (const vp of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 800 }
  ]) {
    test(`Neon Wreckers route picks a driver, starts, pauses on blur and switches to 2P on ${vp.name}`, async ({
      page
    }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

      await page.setViewportSize(vp);
      await page.goto('/games/neon-wreckers', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveTitle(/Neon Wreckers/i);
      await expect(page.getByTestId('neon-wreckers-cabinet')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('wreckers-canvas')).toBeVisible();

      await page.getByTestId('wreckers-p1-chrome').click();
      await expect(page.getByTestId('wreckers-p1-chrome')).toHaveAttribute('aria-checked', 'true');
      await page.getByTestId('wreckers-start-btn').click();
      await expect(page.getByTestId('wreckers-title-overlay')).toBeHidden();

      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await expect(page.getByTestId('wreckers-pause-overlay')).toBeVisible({ timeout: 5000 });
      await page.getByRole('button', { name: 'CHANGE DRIVERS' }).click();
      await page.getByTestId('wreckers-mode-2p').click();
      await expect(page.getByTestId('wreckers-p2-rae')).toBeVisible();
      await page.getByTestId('wreckers-start-btn').click();
      await expect(page.getByTestId('wreckers-pause-btn')).toBeVisible();

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(2);
      expect(pageErrors).toEqual([]);
    });
  }
});

// The shared fixture answers the age gate for every other test, so check here that it still blocks.
test.describe('Vegas 18+ gate', () => {
  test.use({ ageDeclared: false });

  test('a new visitor is asked for their age and sees no game, and the page has one h1', async ({ page }) => {
    await page.goto('/games/slots', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.tm-vegas-gate-shell').getByText(/The Vegas Room is 18\+/i).first()).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.tm-slot-switcher-bar')).toHaveCount(0);
  });
});

test.describe('T-046 home, Reels and report fixes', () => {
  test('bounty button opens the Forge with BOUNTY title and stays open', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));

    await page.route('**/rest/v1/rpc/get_active_bounty*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          bounty: {
            id: '00000000-0000-4000-8000-00000000b777',
            tag: 'coffee',
            prompt: 'Monday morning coffee',
            category: 'relatable',
            prize_mdollarz: 25,
            ends_at: new Date(Date.now() + 3600000).toISOString(),
            template_id: 'tpl-drake-compare',
            image_url: '/seed/tpl-drake-compare.webp'
          },
          my_award: null
        })
      });
    });

    await page.goto('/games', { waitUntil: 'domcontentloaded' });
    const bountyBtn = page.getByTestId('weekly-bounty-accept');
    await expect(bountyBtn).toBeVisible({ timeout: 15000 });
    await bountyBtn.click();

    const forge = page.locator('.tm-forge');
    await expect(forge).toBeVisible({ timeout: 10000 });
    await expect(forge.locator('.tm-forge-publish input.tm-input')).toHaveValue(
      'BOUNTY: Monday morning coffee'
    );
    await page.waitForTimeout(400);
    await expect(forge).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('a visitor enters the battle from the home page without opening a window', async ({ page }) => {
    let entry = null;
    const json = (route, body) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
        body: JSON.stringify(body)
      });
    await page.route('**/rest/v1/rpc/get_battle_state*', (route) =>
      json(route, {
        ok: true,
        battle: {
          id: '00000000-0000-4000-8000-00000000b077',
          title: '3AM Cat Check',
          image_url: '/seed/battle-3am-cat.webp',
          ends_at: new Date(Date.now() + 8 * 3600 * 1000).toISOString()
        },
        entries: [],
        entry_count: 0,
        human_entry_count: 0,
        my_votes: [],
        my_skips: [],
        my_entry: entry,
        previous: null
      })
    );
    await page.route('**/auth/v1/signup*', (route) =>
      json(route, {
        access_token: 'x.y.z',
        refresh_token: 'r',
        expires_in: 3600,
        token_type: 'bearer',
        user: { id: '00000000-0000-4000-8000-000000000009', is_anonymous: true }
      })
    );
    await page.route('**/functions/v1/submit-caption-entry*', (route) => {
      if (route.request().method() === 'OPTIONS') return json(route, {});
      const sent = route.request().postDataJSON();
      entry = { id: '00000000-0000-4000-8000-000000000050', top_text: sent.topText, bottom_text: sent.bottomText, status: 'approved' };
      return json(route, { ok: true, status: 'approved' });
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Be the first to enter')).toHaveCount(0);
    await expect(page.getByTestId('home-yesterday-winner')).toHaveCount(0);
    const picture = page.locator('.tm-battle-hero-media');
    await expect(page.getByTestId('battle-hero-ai-label')).toBeVisible();
    await page.getByTestId('battle-hero-input').fill('When the wifi drops');
    // Next on the top line moves to the bottom line; it doesn't enter half a caption.
    await page.getByTestId('battle-hero-input').press('Enter');
    await expect(page.getByTestId('battle-hero-input-bottom')).toBeFocused();
    await page.getByTestId('battle-hero-input-bottom').fill('Meet your family');
    await expect(picture).toContainText(/when the wifi drops/i);
    await expect(picture).toContainText(/meet your family/i);
    await page.getByTestId('battle-hero-enter').click();
    await expect(page.getByTestId('battle-hero-challenge')).toBeVisible({ timeout: 10000 });
    await expect(picture).toContainText(/when the wifi drops/i);
    await expect(picture).toContainText(/meet your family/i);

    await page.locator('.tm-mobile-dock .tm-dock-btn', { hasText: 'Browse' }).click();
    await expect(page).toHaveURL(/\/browse$/);
    await expect(page.getByTestId('browse-layout')).toBeVisible();
  });

  test('Back works between Today, Browse, topics and saved memes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const nav = page.getByRole('navigation', { name: 'Main' }).first();
    const topic = (name) => page.locator('.tm-home-feed .tm-tab', { hasText: name }).first();
    const today = page.getByTestId('home-daily-hub');
    const browse = page.getByTestId('browse-layout');

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await nav.getByText('Browse').click();
    await expect(page).toHaveURL(/\/browse$/);
    await topic('Dank').click();
    await expect(page).toHaveURL(/\/memes\/dank$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/browse$/);
    await expect(browse).toBeVisible();

    // The Back pill leaves a topic in one press.
    await topic('Dank').click();
    await expect(page).toHaveURL(/\/memes\/dank$/);
    await page.locator('header').getByRole('button', { name: /Back/i }).first().click();
    await expect(today).toBeVisible();
    await expect(page).toHaveURL(/:\d+\/$/);

    // The saved filter must not follow you back to Today.
    await page.locator('.tm-extras-hud-btn').click();
    await page.getByRole('button', { name: /saved/i }).first().click();
    await expect(page).toHaveURL(/\/browse$/);
    await expect(browse).toBeVisible();
    for (let i = 0; i < 4 && new URL(page.url()).pathname !== '/'; i += 1) await page.goBack();
    await expect(today).toBeVisible();

    // Topic page -> All goes straight to /browse, without passing through Today.
    await page.goto('/memes/dank', { waitUntil: 'domcontentloaded' });
    await expect(browse).toBeVisible();
    await topic('All').click();
    await expect(page).toHaveURL(/\/browse$/);
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      window.__paths = [];
      window.addEventListener('popstate', () => window.__paths.push(window.location.pathname));
    });
    for (let i = 0; i < 3 && !/dank$/.test(new URL(page.url()).pathname); i += 1) await page.goBack();
    expect(await page.evaluate(() => window.__paths)).not.toContain('/');
    await expect(page).toHaveURL(/\/memes\/dank$/);
  });

  test('battle image at 390 is at least 340x300 with no empty strip or horizontal overflow', async ({
    page
  }) => {
    await page.route('**/rest/v1/rpc/get_battle_state*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          battle: {
            id: '00000000-0000-4000-8000-00000000b046',
            title: '3AM Cat Check',
            theme: 'night',
            image_url: '/seed/battle-3am-cat.webp',
            ends_at: new Date(Date.now() + 8 * 3600 * 1000).toISOString()
          },
          entries: [],
          entry_count: 0,
          human_entry_count: 0,
          show_totals: false,
          votes_needed: 3,
          my_votes: [],
          my_skips: [],
          my_entry: null,
          previous: null
        })
      });
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const media = page.locator('.tm-battle-hero-media');
    const img = media.locator('img');
    await expect(img).toBeVisible({ timeout: 15000 });

    const mediaBox = await media.boundingBox();
    const imgBox = await img.boundingBox();
    expect(imgBox.width).toBeGreaterThanOrEqual(340);
    expect(imgBox.height).toBeGreaterThanOrEqual(300);
    expect(Math.abs(mediaBox.height - imgBox.height)).toBeLessThanOrEqual(2);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);
  });

  test('DO NOT PRESS button appears on timer, X dismisses it for the session', async ({ page }) => {
    await page.clock.install();
    await page.goto('/browse', { waitUntil: 'domcontentloaded' });
    await page.clock.runFor(500);

    const visitBtn = page.getByTestId('chaos-visit-btn');
    for (let i = 0; i < 9; i += 1) {
      if (await visitBtn.isVisible().catch(() => false)) break;
      await page.clock.runFor(10_000);
      await page.clock.runFor(200);
    }
    await expect(visitBtn).toBeVisible({ timeout: 5000 });

    const dismissBtn = page.getByTestId('chaos-visit-dismiss');
    await expect(dismissBtn).toBeVisible();
    const btnBox = await visitBtn.boundingBox();
    const dismissBox = await dismissBtn.boundingBox();
    expect(btnBox.width).toBeGreaterThanOrEqual(44);
    expect(btnBox.height).toBeGreaterThanOrEqual(44);
    expect(dismissBox.width).toBeGreaterThanOrEqual(44);
    expect(dismissBox.height).toBeGreaterThanOrEqual(44);

    await dismissBtn.click();
    await expect(visitBtn).toBeHidden();

    for (let i = 0; i < 6; i += 1) {
      await page.clock.runFor(60_000);
    }
    await expect(visitBtn).toHaveCount(0);
  });

  test('DO NOT PRESS button does not appear while a modal is open', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.clock.install();
    await page.goto('/browse', { waitUntil: 'domcontentloaded' });
    await page.clock.runFor(500);

    await page.locator('.tm-auth-cta').click();
    await expect(page.locator('.tm-auth-modal')).toBeVisible({ timeout: 5000 });

    for (let i = 0; i < 9; i += 1) {
      await page.clock.runFor(10_000);
    }
    await expect(page.getByTestId('chaos-visit-btn')).toHaveCount(0);
  });

  test('DO NOT PRESS button does not appear in lite performance mode', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('tm_lite_perf_v1', 'true');
    });
    await page.clock.install();
    await page.goto('/browse', { waitUntil: 'domcontentloaded' });
    await page.clock.runFor(500);

    for (let i = 0; i < 9; i += 1) {
      await page.clock.runFor(10_000);
    }
    await expect(page.getByTestId('chaos-visit-btn')).toHaveCount(0);
  });

  test('opening the Reels comments drawer loads comments from the backend', async ({ page }) => {
    const memeId = '00000000-0000-4000-8000-00000000c111';
    await page.route('**/rest/v1/memes*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: memeId,
            title: 'Reels Comments Test Meme',
            category: 'dank',
            image_url: '/seed/battle-3am-cat.webp',
            author_name: 'ReelMaker',
            score: 12,
            reactions: { '🔥': 3, '💀': 0, '😂': 1, '🗿': 0 },
            media_type: 'image',
            status: 'approved',
            comments_count: 2,
            created_at: new Date().toISOString()
          }
        ])
      });
    });
    await page.route('**/rest/v1/comments*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: '00000000-0000-4000-8000-00000000c201',
            meme_id: memeId,
            author_name: 'CommenterOne',
            body: 'First reel comment loaded!',
            status: 'visible',
            created_at: new Date().toISOString()
          },
          {
            id: '00000000-0000-4000-8000-00000000c202',
            meme_id: memeId,
            author_name: 'CommenterTwo',
            body: 'Second reel comment loaded!',
            status: 'visible',
            created_at: new Date().toISOString()
          }
        ])
      });
    });

    await page.goto('/reels', { waitUntil: 'domcontentloaded' });
    const slide = page.locator('.tm-reels-slide.active');
    const commentsBtn = slide.locator('button[title="Comments"]');
    await expect(commentsBtn).toBeVisible({ timeout: 15000 });
    await expect(commentsBtn.locator('.tm-reels-action-lbl')).toHaveText('2');

    await commentsBtn.click();
    const drawer = slide.locator('.tm-reels-comments-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('First reel comment loaded!', { timeout: 5000 });
    await expect(drawer).toContainText('Second reel comment loaded!');
  });

  test('ArrowDown advances Reels by one; three quick presses advance by three', async ({ page }) => {
    const memes = Array.from({ length: 6 }).map((_, idx) => ({
      id: `00000000-0000-4000-8000-00000000d00${idx + 1}`,
      title: `Reel Slide ${idx + 1}`,
      category: 'dank',
      image_url: '/seed/battle-3am-cat.webp',
      author_name: `ReelUser${idx + 1}`,
      score: 10 + idx,
      reactions: { '🔥': 1, '💀': 0, '😂': 0, '🗿': 0 },
      media_type: 'image',
      status: 'approved',
      created_at: new Date(Date.now() - idx * 60_000).toISOString()
    }));

    await page.route('**/rest/v1/memes*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(memes)
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/reels', { waitUntil: 'domcontentloaded' });
    const counter = page.locator('.tm-reels-counter');
    await expect(counter).toContainText('1 /', { timeout: 15000 });

    await page.keyboard.press('ArrowDown');
    await expect(counter).toContainText('2 /');
    await page.waitForTimeout(900);
    await expect(counter).toContainText('2 /');

    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(30);
    }
    await expect(counter).toContainText('5 /');
    await page.waitForTimeout(900);
    await expect(counter).toContainText('5 /');
  });

  test('Tab stays inside the report sheet, and focus returns to opener on close', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/browse', { waitUntil: 'domcontentloaded' });

    const reportBtn = page.locator('button[aria-label*="Report" i]').first();
    await expect(reportBtn).toBeVisible({ timeout: 15000 });
    await reportBtn.click();

    const sheet = page.locator('.tm-report-sheet');
    await expect(sheet).toBeVisible({ timeout: 5000 });

    for (let i = 0; i < 15; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => {
        const s = document.querySelector('.tm-report-sheet');
        return Boolean(s && s.contains(document.activeElement));
      });
      expect(inside).toBe(true);
    }
    for (let i = 0; i < 15; i += 1) {
      await page.keyboard.press('Shift+Tab');
      const inside = await page.evaluate(() => {
        const s = document.querySelector('.tm-report-sheet');
        return Boolean(s && s.contains(document.activeElement));
      });
      expect(inside).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(reportBtn).toBeFocused();
  });

  test('late report result does not close a different meme in theater', async ({ page }) => {
    const memeAlphaId = '00000000-0000-4000-8000-00000000e101';
    const memeBetaId = '00000000-0000-4000-8000-00000000e102';
    await page.route('**/rest/v1/memes*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: memeAlphaId,
            title: 'Meme Alpha To Report',
            category: 'dank',
            image_url: '/seed/battle-3am-cat.webp',
            author_name: 'AuthorAlpha',
            score: 20,
            reactions: { '🔥': 2, '💀': 0, '😂': 0, '🗿': 0 },
            media_type: 'image',
            status: 'approved',
            created_at: new Date().toISOString()
          },
          {
            id: memeBetaId,
            title: 'Meme Beta Stay Open',
            category: 'dank',
            image_url: '/seed/battle-3am-cat.webp',
            author_name: 'AuthorBeta',
            score: 18,
            reactions: { '🔥': 1, '💀': 0, '😂': 0, '🗿': 0 },
            media_type: 'image',
            status: 'approved',
            created_at: new Date(Date.now() - 60_000).toISOString()
          }
        ])
      });
    });

    let releaseReport = null;
    let reportInFlight = false;
    await page.route('**/rest/v1/rpc/report_content*', async (route) => {
      reportInFlight = true;
      await new Promise((resolve) => {
        releaseReport = resolve;
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, hidden: true, already_reported: false })
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/browse', { waitUntil: 'domcontentloaded' });

    const alphaTitle = page.locator('.mc-title', { hasText: 'Meme Alpha To Report' }).first();
    await expect(alphaTitle).toBeVisible({ timeout: 15000 });
    await alphaTitle.click();

    const theater = page.locator('.tm-theater-modal');
    await expect(theater).toBeVisible({ timeout: 5000 });
    await expect(theater).toContainText('Meme Alpha To Report');

    await theater.locator('.tm-theater-report-btn').click();
    const sheet = page.locator('.tm-report-sheet');
    await expect(sheet).toBeVisible();
    await sheet.locator('.tm-report-reason').first().click();
    await sheet.locator('button[type="submit"]').click();

    await expect.poll(() => reportInFlight, { timeout: 5000 }).toBe(true);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();

    await page.keyboard.press('ArrowRight');
    await expect(theater).toContainText('Meme Beta Stay Open', { timeout: 5000 });

    releaseReport();
    await page.waitForTimeout(400);
    await expect(theater).toBeVisible();
    await expect(theater).toContainText('Meme Beta Stay Open');
  });
});

// Engagement 2 (7 Dec 2026): blackjack, poker and Invaders link to the Daily Caption Battle.
test('Blackjack, poker and Invaders show a Caption Battle link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, id] of [
    ['/games/blackjack', 'blackjack'],
    ['/games/poker', 'poker'],
    ['/games/meme-invaders', 'invaders']
  ]) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId(`battle-link-${id}`)).toBeVisible({ timeout: 20000 });
  }
});

// T-055: new Daily Run arcade games load, start and don't overflow on phone + desktop.
test.describe('T-055 new arcade games', () => {
  const games = [
    { path: '/games/meme-crossing', title: /Meme Crossing/i, cabinet: 'meme-crossing-cabinet', canvas: 'meme-crossing-canvas', start: 'crossing-start-btn' },
    { path: '/games/meme-defense', title: /Meme Defense/i, cabinet: 'meme-defense-cabinet', canvas: 'meme-defense-canvas', start: 'defense-start-endless-btn' },
    { path: '/games/ghost-lap', title: /Ghost Lap/i, cabinet: 'ghost-lap-cabinet', canvas: 'ghost-lap-canvas', start: 'ghostlap-start-endless-btn' }
  ];
  for (const vp of [{ name: 'phone', width: 390, height: 844 }, { name: 'desktop', width: 1280, height: 800 }]) {
    for (const g of games) {
      test(`${g.path} loads and starts on ${vp.name}`, async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err?.message || String(err)));
        await page.setViewportSize(vp);
        await page.goto(g.path, { waitUntil: 'domcontentloaded' });
        await expect(page).toHaveTitle(g.title);
        await expect(page.getByTestId(g.cabinet)).toBeVisible({ timeout: 15000 });
        const canvas = page.getByTestId(g.canvas);
        await expect(canvas).toBeVisible();
        expect(await canvas.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
        await page.getByTestId(g.start).click();
        await page.waitForTimeout(800);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(1);
        expect(pageErrors).toEqual([]);
      });
    }
  }
});
