const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const sql = fs.readFileSync('supabase/migrations/20261212164500_duel_disconnect_forfeit_5s.sql', 'utf8');
const liveDuel = fs.readFileSync('ingilizce/live-duel.js', 'utf8');
const wordRace = fs.readFileSync('ingilizce/live-word-race.js', 'utf8');
const sapanDuel = fs.readFileSync('ingilizce/sapan-duel.js', 'utf8');

test('SQL migration adds 5-second disconnect forfeit columns and logic to all three duel engines', () => {
  for (const table of ['public.dm_live_duels', 'public.dm_word_races', 'dm_private.sapan_matches']) {
    assert.match(sql, new RegExp(`alter table ${table.replace('.', '\\.')}[\\s\\S]*?host_seen_at[\\s\\S]*?guest_seen_at[\\s\\S]*?host_left_at[\\s\\S]*?guest_left_at[\\s\\S]*?forfeit_side`));
  }
  assert.match(sql, /create or replace function public\.dm_duel_presence\(/);
  assert.match(sql, /create or replace function dm_private\.duel_check_forfeit\(/);
  assert.match(sql, /create or replace function dm_private\.race_settle_forfeit\(/);
  assert.match(sql, /opp_left <= now_at - interval '5 seconds'/);
  assert.match(sql, /sapan_award_winner\(\)[\s\S]*?new\.forfeit_side = 'host'[\s\S]*?new\.forfeit_side = 'guest'/);
});

test('all three live duel clients send 2s heartbeats, keepalive away signals, and display forfeit victory', () => {
  assert.match(liveDuel, /function watchDuelPresence\(/);
  assert.match(liveDuel, /keepaliveRpc\('dm_duel_presence'/);
  assert.match(liveDuel, /oyundan ayrıldığı için hükmen kazandın!/);
  assert.match(liveDuel, /raceBridge:\{rpc,keepaliveRpc,/);

  assert.match(wordRace, /function startRacePresence\(/);
  assert.match(wordRace, /keepaliveRpc\?\.\('dm_word_race',\s*\{p_op:'presence'/);
  assert.match(wordRace, /oyundan ayrıldığı için hükmen kazandın!/);

  assert.match(sapanDuel, /function sendSapanAway\(/);
  assert.match(sapanDuel, /keepaliveRpc\?\.\('dm_sapan_duel',\s*\{\s*p_op:\s*'presence'/);
  assert.match(sapanDuel, /match\.outcome \|\|/);
  assert.match(sapanDuel, /oyundan ayrıldığı için hükmen kazandın!/);
});
