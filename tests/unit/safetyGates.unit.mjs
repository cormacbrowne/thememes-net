// T-030 (D-010): account + age gates for uploads, comment age check, Vegas 18+ gate, report
// reasons, held videos, nickname filter and the safety migration.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AGE_KEY,
  AGE_LOCK_KEY,
  REFUSAL_LOCK_MS,
  parseDeclaredAge,
  getAgeStatus,
  declareAge,
  confirmOver16,
  getVegasStatus,
  declareVegasAge,
  checkUploadGate,
  checkCommentGate
} from '../../src/utils/ageGate.js';
import {
  REPORT_REASONS,
  shouldAutoHide,
  SUPPORT_REASONS,
  heldVideoPaths,
  heldPathsForMeme
} from '../../supabase/functions/_shared/moderationQueue.js';
import { PUBLISH_ERRORS } from '../../supabase/functions/_shared/publishCore.js';
import { TEXT_MODERATION } from '../../supabase/functions/_shared/textModerationConfig.js';
import { sanitizePlayerName } from '../../src/utils/multiplayer/roomCore.js';
import { ENCODED_BLOCKLIST, rot13 } from '../../supabase/functions/_shared/textBlocklist.js';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries(m)
  };
}

const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);
const realUser = { user: { id: 'e3807291-f57c-4861-b39e-3a132deda449', is_anonymous: false } };
const anonUser = { user: { id: 'e3807291-f57c-4861-b39e-3a132deda449', is_anonymous: true } };

test('parseDeclaredAge accepts whole numbers 1-120 only', () => {
  assert.equal(parseDeclaredAge('16'), 16);
  assert.equal(parseDeclaredAge(' 42 '), 42);
  for (const bad of ['', 'abc', '0', '121', '16.5', '-3', '1e2', null]) {
    assert.equal(parseDeclaredAge(bad), null, String(bad));
  }
});

test('16+ gate: pass stores only yes/no answers and a time, never the age', () => {
  const storage = memStorage();
  assert.equal(getAgeStatus({ storage, now: NOW }).status, 'ask');
  const res = declareAge('17', { storage, now: NOW });
  assert.deepEqual(res, { status: 'ok', over18: false });
  const rec = JSON.parse(storage.getItem(AGE_KEY));
  assert.deepEqual(Object.keys(rec).sort(), ['at', 'over16', 'over18']);
  assert.equal(rec.over16, true);
  assert.equal(rec.over18, false);
  assert.ok(!JSON.stringify(storage.dump()).includes('17'), 'the age itself is never stored');
  assert.equal(getAgeStatus({ storage, now: NOW }).status, 'ok');
});

test('16+ gate: under-16 is refused and locked so it cannot retry straight away', () => {
  const storage = memStorage();
  assert.equal(declareAge('15', { storage, now: NOW }).status, 'refused');
  assert.equal(getAgeStatus({ storage, now: NOW + 1000 }).status, 'locked');
  assert.equal(declareAge('30', { storage, now: NOW + 1000 }).status, 'locked');
  assert.equal(confirmOver16(true, { storage, now: NOW + 1000 }).status, 'locked');
  assert.ok(Number(storage.getItem(AGE_LOCK_KEY)) >= NOW + REFUSAL_LOCK_MS);
  // After the lock the question is asked again (the refused answer is not "ok").
  assert.equal(getAgeStatus({ storage, now: NOW + REFUSAL_LOCK_MS + 1 }).status, 'ask');
});

test('invalid answers change nothing', () => {
  const storage = memStorage();
  assert.equal(declareAge('lots', { storage, now: NOW }).status, 'invalid');
  assert.equal(getAgeStatus({ storage, now: NOW }).status, 'ask');
});

test('upload gate: anonymous or signed-out sessions need an account first', () => {
  const storage = memStorage();
  declareAge('30', { storage, now: NOW });
  assert.deepEqual(checkUploadGate(null, { storage, now: NOW }), { ok: false, reason: 'account_required' });
  assert.deepEqual(checkUploadGate(anonUser, { storage, now: NOW }), { ok: false, reason: 'account_required' });
  assert.deepEqual(checkUploadGate(realUser, { storage, now: NOW }), { ok: true });
});

test('upload gate: a real account still needs the 16+ answer, and a refusal locks it', () => {
  const storage = memStorage();
  assert.deepEqual(checkUploadGate(realUser, { storage, now: NOW }), { ok: false, reason: 'age_required' });
  declareAge('13', { storage, now: NOW });
  assert.deepEqual(checkUploadGate(realUser, { storage, now: NOW }), { ok: false, reason: 'age_locked' });
});

test('comment gate: one-time "I\'m 16 or over" per device, under-16 refused', () => {
  const storage = memStorage();
  assert.equal(checkCommentGate({ storage, now: NOW }).reason, 'age_required');
  assert.equal(confirmOver16(true, { storage, now: NOW }).status, 'ok');
  assert.equal(checkCommentGate({ storage, now: NOW }).ok, true);

  const other = memStorage();
  assert.equal(confirmOver16(false, { storage: other, now: NOW }).status, 'refused');
  assert.equal(checkCommentGate({ storage: other, now: NOW }).reason, 'age_locked');
});

test('Vegas 18+ gate: asks, remembers a pass, refuses and locks under-18s', () => {
  const storage = memStorage();
  assert.equal(getVegasStatus({ storage, now: NOW }).status, 'ask');
  assert.equal(declareVegasAge('17', { storage, now: NOW }).status, 'refused');
  assert.equal(getVegasStatus({ storage, now: NOW + 5 }).status, 'locked');
  assert.equal(declareVegasAge('40', { storage, now: NOW + 5 }).status, 'locked');

  const adult = memStorage();
  assert.equal(declareVegasAge('40', { storage: adult, now: NOW }).status, 'ok');
  assert.equal(getVegasStatus({ storage: adult, now: NOW }).status, 'ok');
});

test('Vegas gate follows the account answer on the same device', () => {
  const a = memStorage();
  declareAge('25', { storage: a, now: NOW });
  assert.equal(getVegasStatus({ storage: a, now: NOW }).status, 'ok');
  const b = memStorage();
  declareAge('16', { storage: b, now: NOW });
  assert.equal(getVegasStatus({ storage: b, now: NOW }).status, 'refused');
});

test('server error codes exist for the new upload gates', () => {
  assert.equal(PUBLISH_ERRORS.ACCOUNT_REQUIRED, 'account_required');
  assert.equal(PUBLISH_ERRORS.AGE_REQUIRED, 'age_required');
});

test('publish-meme refuses anonymous uploads and requires the 16+ flag server-side', () => {
  const src = fs.readFileSync(path.resolve('supabase/functions/publish-meme/index.ts'), 'utf8');
  assert.match(src, /if \(user\.is_anonymous\) return fail\(req, 403, PUBLISH_ERRORS\.ACCOUNT_REQUIRED\)/);
  assert.match(src, /PUBLISH_ERRORS\.AGE_REQUIRED/);
  // G7: held videos go to the private quarantine bucket, never straight to the public one.
  assert.match(src, /putHeld\(held\.heldVideo/);
  assert.doesNotMatch(src, /putPublic\(`videos\//);
});

test('report reasons: legal order and labels; child and "me" hide after 1 report', () => {
  assert.deepEqual(
    REPORT_REASONS.map((r) => r.label),
    [
      'Sexual content', 'Violence', 'Hate', 'Bullying', 'Self-harm or suicide', 'Terrorism', 'Scam',
      'Involves a child', 'This is me / someone I know', 'Spam', 'Copyright', 'Other'
    ]
  );
  assert.equal(REPORT_REASONS.find((r) => r.label === 'Involves a child').id, 'child');
  assert.equal(shouldAutoHide(1, 'child'), true);
  assert.equal(shouldAutoHide(1, 'me'), true);
  assert.equal(shouldAutoHide(1, 'bullying'), false);
  assert.equal(shouldAutoHide(3, 'spam'), true);
  assert.deepEqual([...SUPPORT_REASONS].sort(), ['bullying', 'child', 'self_harm']);
});

test('held video paths stay in private folders and map to the final public paths', () => {
  const id = '76565181-fda4-46f8-aa65-2bb9b6eb3b4c';
  assert.deepEqual(heldVideoPaths(id, 'webm'), {
    heldVideo: `held/${id}.webm`,
    heldPoster: `held/${id}-poster.webp`,
    publicVideo: `videos/${id}.webm`,
    publicPoster: `posters/${id}.webp`
  });
  assert.equal(heldPathsForMeme({ id, media_type: 'image' }), null);
  assert.equal(heldPathsForMeme({ id, media_type: 'video', image_url: `https://x/videos/${id}.mp4` }).heldVideo, `held/${id}.mp4`);
});

test('G12: multiplayer nicknames go through the text filter', () => {
  assert.equal(sanitizePlayerName('NeonAce'), 'NeonAce');
  const slur = rot13(ENCODED_BLOCKLIST[0][0]);
  assert.equal(sanitizePlayerName(slur, 'Player'), 'Player');
  assert.equal(sanitizePlayerName('www.evil.example', 'Player'), 'Player');
});

test('G18: OpenAI illicit category is scored', () => {
  assert.ok(TEXT_MODERATION.thresholds.illicit);
});

test('T-030 migration: reasons, one-report hide, appeals, username reset, instant alerts', () => {
  const dir = path.resolve('supabase/migrations');
  const file = fs.readdirSync(dir).find((f) => f.includes('t030_online_safety'));
  assert.ok(file, 'migration exists');
  const sql = fs.readFileSync(path.join(dir, file), 'utf8');
  for (const r of REPORT_REASONS.map((x) => x.id)) assert.ok(sql.includes(`'${r}'`), `reason ${r} in SQL`);
  assert.match(sql, /report_reason_hides_at_once[\s\S]*'child', 'me'/);
  assert.match(sql, /'copyright', 'photo_of_me', 'privacy', 'appeal', 'other'/);
  assert.match(sql, /set bio = '', username = null/);
  assert.match(sql, /after insert on public\.moderation_incidents/);
  assert.match(sql, /after insert on public\.reports/);
  assert.match(sql, /after insert on public\.content_reports/);
  assert.match(sql, /add column if not exists age_16_plus boolean/);
  assert.doesNotMatch(sql, /date_of_birth|birth_date|\bdob\b/i);
  assert.match(sql, /revoke all on function public\.moderation_instant_alert\(text\) from public, anon, authenticated/);
});
