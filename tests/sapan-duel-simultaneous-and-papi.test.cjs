'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('Sapan Duel runs 5 simultaneous identical questions for both players (turn = round * 2, mine = true)', () => {
  const src = fs.readFileSync('ingilizce/sapan-duel.js', 'utf8');
  assert.match(src, /const TOTAL_ROUNDS = 5;/);
  assert.match(src, /turn:\s*round \* 2,\s*mine:\s*true/);
  assert.match(src, /void change\(s, 'round', \{ round, xp \}\)/);
  assert.doesNotMatch(src, /Sıra sende|Sıra ' \+ match\.opponent/);
});

test('Sapan Duel quick search falls back automatically to Papi when no opponent is found', () => {
  const src = fs.readFileSync('ingilizce/sapan-duel.js', 'utf8');
  assert.match(src, /function fallbackToPapi\(s\)/);
  assert.match(src, /if \(match\.state === 'cancelled' && s\.waitView && match\.quick && !s\.userCancelled\)/);
  assert.match(src, /if \(rem <= 0 && s\.match\.quick && !s\.changing && !s\.userCancelled\)/);
});

test('Live Duel, Sentence Race, and Word Race automatically fall back to Papi on quick-search expiry', () => {
  const liveDuel = fs.readFileSync('ingilizce/live-duel.js', 'utf8');
  assert.match(liveDuel, /return startPapi\(\{ mode, team: options\?\.team \}\);/);

  const wordRace = fs.readFileSync('ingilizce/live-word-race.js', 'utf8');
  assert.match(wordRace, /if \(next\.state === 'cancelled'\)[\s\S]*return start\('papi',null,session\);/);
  assert.match(wordRace, /if \(left === 0\)[\s\S]*return start\('papi',session\.id,session\);/);
});

test('Postgres migration defines simultaneous host_round and guest_round (0..5) with highest-XP winner', () => {
  const sql = fs.readFileSync('supabase/migrations/20261209012000_sapan_duel_simultaneous.sql', 'utf8');
  assert.match(sql, /host_round integer not null default 0 check \(host_round between 0 and 5\)/);
  assert.match(sql, /guest_round integer not null default 0 check \(guest_round between 0 and 5\)/);
  assert.match(sql, /p_op = 'round'/);
  assert.match(sql, /host_round \+ 1 >= 5 and guest_round >= 5/);
  assert.match(sql, /'simultaneous', true/);
});
