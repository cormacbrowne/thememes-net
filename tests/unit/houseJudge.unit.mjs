// T-051 House Judge: the migration keeps house votes out of scores and only breaks ties.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20261217230000_t051_house_judge.sql'), 'utf8');

test('ranking: votes first, then the House Judge pick, then earliest entry', () => {
  assert.match(sql, /order by score desc, \(id = v_pick\) desc nulls last, created_at asc/);
});

test('house captions and house users can never rank or be picked', () => {
  const pick = sql.slice(sql.indexOf('function public.house_judge_pick'), sql.indexOf('revoke all'));
  assert.match(pick, /not e\.is_house/);
  assert.match(pick, /not public\.is_house_user\(e\.user_id\)/);
  const close = sql.slice(sql.indexOf('function public.close_battle'));
  assert.match(close, /and not is_house\s+and not public\.is_house_user\(user_id\)/);
});

test('the pick never touches votes or scores', () => {
  const pick = sql.slice(sql.indexOf('function public.house_judge_pick'), sql.indexOf('revoke all'));
  assert.doesNotMatch(pick, /caption_battle_votes|score\s*=/);
});

test('the draw is truly random, stored once, and never overwrites a valid pick', () => {
  const pick = sql.slice(sql.indexOf('function public.house_judge_pick'), sql.indexOf('revoke all'));
  assert.match(pick, /order by random\(\)/);
  assert.doesNotMatch(pick, /md5\(/);
  assert.match(pick, /b\.house_pick_entry_id is null/);
});

test('the pick is drawn 3 hours before close and is not callable by players', () => {
  assert.match(sql, /ends_at - interval '3 hours' <= now\(\)/);
  assert.match(sql, /revoke all on function public\.house_judge_pick\(uuid\) from public, anon, authenticated/);
});
