import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CAPSULE_MAX_H,
  CAPSULE_MAX_W,
  CAPSULE_OPEN_DATE,
  CAPSULE_STAMP_SITE,
  CAPSULE_TAGS,
  buildCapsuleStampLines,
  fitCapsuleDimensions,
  validateCapsuleText
} from '../../src/utils/timeCapsule.js';

describe('Time Capsule 2026: client-only privacy, tags, and stamp rules', () => {
  it('downscales large phone photos to fit 1080x1350 while keeping aspect ratio', () => {
    const portrait = fitCapsuleDimensions(3024, 4032);
    expect(portrait.width).toBeLessThanOrEqual(CAPSULE_MAX_W);
    expect(portrait.height).toBeLessThanOrEqual(CAPSULE_MAX_H);
    expect(portrait.height).toBe(1350);
    expect(portrait.width).toBe(1012);

    const small = fitCapsuleDimensions(600, 600);
    expect(small).toEqual({ width: 600, height: 600 });
  });

  it('drops GTA/real-brand tags and stamps www.thememes.net without claiming no watermark', () => {
    expect(CAPSULE_TAGS.length).toBeGreaterThanOrEqual(4);
    CAPSULE_TAGS.forEach((t) => {
      expect(t.toLowerCase()).not.toContain('gta');
    });

    const stamp = buildCapsuleStampLines({ tag: CAPSULE_TAGS[0] });
    expect(stamp.sealLine).toContain(CAPSULE_OPEN_DATE);
    expect(stamp.siteLine).toContain(CAPSULE_STAMP_SITE);
    expect(JSON.stringify(stamp).toLowerCase()).not.toContain('no watermark');
  });

  it('validates text against House Rules locally', () => {
    expect(validateCapsuleText({ top: 'HELLO 2026', bottom: 'SEE YOU IN 2027', tag: CAPSULE_TAGS[0] }).ok).toBe(true);
    expect(validateCapsuleText({ top: 'https://evil.example.com', bottom: 'hi', tag: CAPSULE_TAGS[0] }).ok).toBe(false);
  });

  it('makes zero network, upload, storage, sound, or GTA/no-watermark references in source', () => {
    const utilSrc = fs.readFileSync(path.resolve('src/utils/timeCapsule.js'), 'utf8');
    const compSrc = fs.readFileSync(path.resolve('src/components/TimeCapsule2026.jsx'), 'utf8');
    for (const src of [utilSrc, compSrc]) {
      expect(src).not.toMatch(/\bfetch\s*\(/);
      expect(src).not.toMatch(/supabaseClient|createClient|functions\.invoke/);
      expect(src).not.toMatch(/XMLHttpRequest/);
      expect(src).not.toMatch(/localStorage|sessionStorage/);
      expect(src).not.toMatch(/soundEngine|\bsfx\b/i);
      expect(src).not.toMatch(/no watermark/i);
      expect(src).not.toMatch(/\bGTA\b/i);
    }
  });
});
