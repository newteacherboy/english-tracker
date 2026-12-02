import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  smartboardAPI,
  smartboardOps,
  smartboardOperationAllowed,
  normalizeManualCode,
  formatManualCode,
  SMARTBOARD_QR_TTL_SECONDS,
  SMARTBOARD_SESSION_MINUTES,
} from '../supabase/functions/diji-api/smartboard.mjs';

const require = createRequire(import.meta.url);
const qrSvg = require('../tahta/qr-svg.js');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');

const sha256 = async s => crypto.createHash('sha256').update(String(s)).digest('hex');

function createMockDb() {
  const tables = {
    smartboard_pairings: [],
    portal_sessions: [],
    teacher_portal_access: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        student_id: '22222222-2222-4222-8222-222222222222',
        teacher_id: '33333333-3333-4333-8333-333333333333',
        state: 'approved',
        branch_status: 'english',
        version: 1,
        code_digest: 'digest-ok',
      },
      {
        id: '11111111-1111-4111-8111-111111111112',
        student_id: '22222222-2222-4222-8222-222222222223',
        teacher_id: null,
        state: 'pending',
        branch_status: 'english',
        version: 1,
        code_digest: 'digest-pending',
      },
      {
        id: '11111111-1111-4111-8111-111111111113',
        student_id: '22222222-2222-4222-8222-222222222224',
        teacher_id: '33333333-3333-4333-8333-333333333334',
        state: 'approved',
        branch_status: 'pending',
        version: 1,
        code_digest: 'digest-branch',
      },
      {
        id: '11111111-1111-4111-8111-111111111114',
        student_id: '22222222-2222-4222-8222-222222222225',
        teacher_id: '33333333-3333-4333-8333-333333333335',
        state: 'approved',
        branch_status: 'english',
        version: 1,
        code_digest: 'digest-unverified',
      },
    ],
    teachers: [
      { id: '33333333-3333-4333-8333-333333333333', username: 'elif_ogretmen', full_name: 'Elif Yılmaz', active: true, frozen_at: null },
      { id: '33333333-3333-4333-8333-333333333334', username: 'brans_bekleyen', full_name: 'Branş Bekleyen', active: true, frozen_at: null },
      { id: '33333333-3333-4333-8333-333333333335', username: 'mail_bekleyen', full_name: 'Mail Bekleyen', active: true, frozen_at: null },
    ],
    students: [
      { id: '22222222-2222-4222-8222-222222222222', username: 'elif_kisisel', full_name: 'Elif Yılmaz', email_verified_at: '2026-10-01T00:00:00Z', status: 'approved', frozen_at: null },
      { id: '22222222-2222-4222-8222-222222222223', username: 'yeni_ogretmen', full_name: 'Yeni Öğretmen', email_verified_at: '2026-10-01T00:00:00Z', status: 'approved', frozen_at: null },
      { id: '22222222-2222-4222-8222-222222222224', username: 'brans_bekleyen', full_name: 'Branş Bekleyen', email_verified_at: '2026-10-01T00:00:00Z', status: 'approved', frozen_at: null },
      { id: '22222222-2222-4222-8222-222222222225', username: 'mail_bekleyen', full_name: 'Mail Bekleyen', email_verified_at: null, status: 'approved', frozen_at: null },
      { id: '22222222-2222-4222-8222-222222222226', username: 'normal_ogrenci', full_name: 'Ali Öğrenci', email_verified_at: '2026-10-01T00:00:00Z', status: 'approved', frozen_at: null },
      { id: '44444444-4444-4444-8444-444444444444', username: 'elif_ogretmen · Öğretmen Denemesi 1234abcd', full_name: 'Elif Preview', email_verified_at: null, status: 'approved', frozen_at: null },
    ],
  };

  function makeQuery(tableName) {
    const filters = [];
    let orderCol = null;
    let orderAsc = true;
    let limitN = null;
    let insertPayload = null;

    const run = () => {
      let rows = tables[tableName] || [];
      if (insertPayload) {
        const rec = {
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...insertPayload,
        };
        tables[tableName].push(rec);
        return [rec];
      }
      rows = rows.filter(r => filters.every(fn => fn(r)));
      if (orderCol) {
        rows = [...rows].sort((a, b) => {
          const av = a[orderCol] ?? '';
          const bv = b[orderCol] ?? '';
          return orderAsc ? (av > bv ? 1 : av < bv ? -1 : 0) : (av < bv ? 1 : av > bv ? -1 : 0);
        });
      }
      if (limitN !== null) rows = rows.slice(0, limitN);
      return rows;
    };

    const q = {
      select() { return q; },
      insert(obj) { insertPayload = obj; return q; },
      eq(col, val) { filters.push(r => r[col] === val); return q; },
      in(col, vals) { filters.push(r => vals.includes(r[col])); return q; },
      is(col, val) { filters.push(r => r[col] === val); return q; },
      or() { return q; },
      order(col, opts = {}) { orderCol = col; orderAsc = opts.ascending !== false; return q; },
      limit(n) { limitN = n; return q; },
      async maybeSingle() {
        const rows = run();
        return { data: rows[0] || null, error: null };
      },
      async single() {
        const rows = run();
        return { data: rows[0] || null, error: rows[0] ? null : { message: 'not found' } };
      },
      then(resolve, reject) {
        try { resolve({ data: run(), error: null }); } catch (e) { reject(e); }
      },
    };
    return q;
  }

  return {
    tables,
    from(name) { return makeQuery(name); },
    async rpc(name, args) {
      if (name === 'dm_smartboard_approve') {
        const row = tables.smartboard_pairings.find(r =>
          (args.p_pair_token_hash && r.pair_token_hash === args.p_pair_token_hash) ||
          (args.p_manual_code_hash && r.manual_code_hash === args.p_manual_code_hash)
        );
        if (!row) return { data: { ok: false, code: 'not_found' }, error: null };
        if (['approved', 'claimed'].includes(row.status)) return { data: { ok: false, code: 'already_used' }, error: null };
        if (row.status === 'revoked') return { data: { ok: false, code: 'revoked' }, error: null };
        if (row.status === 'expired' || Date.parse(row.expires_at) <= Date.now()) {
          row.status = 'expired';
          return { data: { ok: false, code: 'expired' }, error: null };
        }
        row.status = 'approved';
        row.approved_at = new Date().toISOString();
        row.approved_teacher_id = args.p_teacher_id;
        row.approved_access_id = args.p_access_id;
        row.approved_access_version = args.p_access_version;
        row.approved_by_student_id = args.p_student_id;
        return { data: { ok: true, pairingId: row.id, boardLabel: row.board_label }, error: null };
      }
      if (name === 'dm_smartboard_claim') {
        const row = tables.smartboard_pairings.find(r => r.id === args.p_pairing_id);
        if (!row || row.board_secret_hash !== args.p_board_secret_hash) {
          return { data: { ok: false, code: 'unauthorized' }, error: null };
        }
        if (row.status === 'pending') {
          if (Date.parse(row.expires_at) <= Date.now()) {
            row.status = 'expired';
            return { data: { ok: false, code: 'expired' }, error: null };
          }
          return { data: { ok: false, code: 'pending', expiresAt: row.expires_at }, error: null };
        }
        if (row.status !== 'approved') return { data: { ok: false, code: row.status === 'claimed' ? 'already_claimed' : row.status }, error: null };
        row.status = 'claimed';
        row.claimed_at = new Date().toISOString();
        row.board_expires_at = new Date(Date.now() + (args.p_session_minutes || 60) * 60000).toISOString();
        return {
          data: {
            ok: true,
            pairingId: row.id,
            boardLabel: row.board_label,
            teacherId: row.approved_teacher_id,
            accessId: row.approved_access_id,
            accessVersion: row.approved_access_version,
            studentId: row.approved_by_student_id,
            boardExpiresAt: row.board_expires_at,
          },
          error: null,
        };
      }
      if (name === 'dm_smartboard_revoke') {
        const row = tables.smartboard_pairings.find(r => r.id === args.p_pairing_id);
        if (!row) return { data: { ok: false, code: 'not_found' }, error: null };
        if (args.p_teacher_id && row.approved_teacher_id && row.approved_teacher_id !== args.p_teacher_id) {
          return { data: { ok: false, code: 'forbidden' }, error: null };
        }
        row.status = 'revoked';
        row.revoked_at = new Date().toISOString();
        row.revoked_by = args.p_actor;
        const before = tables.portal_sessions.length;
        tables.portal_sessions = tables.portal_sessions.filter(
          s => !(s.smartboard_pairing_id === row.id && s.session_scope === 'smartboard')
        );
        return { data: { ok: true, pairingId: row.id, revokedSessions: before - tables.portal_sessions.length }, error: null };
      }
      if (name === 'dm_teacher_portal_guest') {
        return { data: '44444444-4444-4444-8444-444444444444', error: null };
      }
      throw new Error('Unexpected RPC: ' + name);
    },
  };
}

function makeHarness() {
  const db = createMockDb();
  const json = (body, status = 200) => ({ status, body });
  const issueSession = async (role, studentId, teacherId, ctx = {}) => {
    const token = 'tok_' + crypto.randomUUID();
    db.tables.portal_sessions.push({
      id: crypto.randomUUID(),
      token,
      role,
      student_id: studentId || null,
      teacher_id: teacherId || null,
      session_scope: ctx.session_scope || 'standard',
      smartboard_pairing_id: ctx.smartboard_pairing_id || null,
      teacher_portal_access_id: ctx.teacher_portal_access_id || null,
      teacher_portal_version: ctx.teacher_portal_version || null,
      expires_at: ctx.expires_at_override || new Date(Date.now() + 3600000).toISOString(),
    });
    return token;
  };

  // Pre-seed phone teacher session so we can assert it is NEVER deleted when revoking a board
  const phoneSession = {
    id: 'phone-session-1',
    role: 'teacher',
    teacher_id: '33333333-3333-4333-8333-333333333333',
    teacher_portal_access_id: '11111111-1111-4111-8111-111111111111',
    teacher_portal_version: 1,
    ogretmenAdi: 'Elif Yılmaz',
    ogretmenKullanici: 'elif_ogretmen',
    session_scope: 'standard',
    smartboard_pairing_id: null,
  };
  db.tables.portal_sessions.push(phoneSession);

  const api = smartboardAPI({
    db,
    json,
    hash: sha256,
    hashPassword: async s => 'pw_' + s,
    issueSession,
    codeKey: 'test-secret-key',
  });

  return { db, api, phoneSession };
}

test('QR SVG generator builds valid crisp SVG for Diji Medu pairing URL', () => {
  const url = 'https://app.dijimedu.com/ingilizce/tahta/?p=AbCdEfGhIjKlMnOpQrStUvWxYz012345';
  const matrix = qrSvg.buildMatrix(url);
  assert.ok(matrix.version >= 4 && matrix.version <= 7);
  assert.equal(matrix.size, matrix.version * 4 + 17);
  // Top-left finder pattern corner must be dark
  assert.equal(matrix.grid[0][0], 1);
  assert.equal(matrix.grid[3][3], 1);
  const svg = qrSvg.toSvg(url);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<path d="M/);
});

test('Manual code normalization & formatting', () => {
  assert.equal(normalizeManualCode('k4m-9pt'), 'K4M9PT');
  assert.equal(formatManualCode('k4m 9pt'), 'K4M-9PT');
  assert.equal(normalizeManualCode('0O1IL2'), ''); // ambiguous chars rejected
  assert.equal(normalizeManualCode('ABC'), '');
});

test('End-to-end QR pairing, single-use guarantee, board secret binding, and independent revoke', async () => {
  const { db, api, phoneSession } = makeHarness();

  // 1. Smartboard creates pairing (2-minute TTL)
  const created = await api.handle('smartboardCreate', { boardLabel: 'Akıllı Tahta (Chrome)' }, null, 'POST');
  assert.equal(created.status, 200);
  assert.equal(created.body.ok, true);
  assert.equal(created.body.ttlSeconds, SMARTBOARD_QR_TTL_SECONDS);
  assert.match(created.body.qrUrl, /^https:\/\/app\.dijimedu\.com\/ingilizce\/tahta\/\?p=/);
  assert.equal(created.body.manualCode.length, 6);

  // 2. Wrong browser cannot poll/claim
  const badPoll = await api.handle('smartboardPoll', {
    pairingId: created.body.pairingId,
    boardSecret: 'wrong_secret_123456789012345678901234',
  }, null, 'POST');
  assert.equal(badPoll.status, 403);

  // 3. Logged-out phone sees login_required
  const guestInspect = await api.handle('smartboardInspect', { pairToken: created.body.pairToken }, null, 'POST');
  assert.equal(guestInspect.body.pairing.status, 'pending');
  assert.equal(guestInspect.body.auth.loggedIn, false);
  assert.equal(guestInspect.body.auth.reason, 'login_required');

  // 4. Student account without teacher authority is blocked
  const studentAuth = { role: 'student', student_id: '22222222-2222-4222-8222-222222222226', session_scope: 'standard' };
  const studentApprove = await api.handle('smartboardApprove', { pairToken: created.body.pairToken }, studentAuth, 'POST');
  assert.equal(studentApprove.status, 403);
  assert.equal(studentApprove.body.code, 'not_teacher');

  // 5. Pending new teacher signup is blocked with teacher_pending
  const pendingTeacherAuth = { role: 'student', student_id: '22222222-2222-4222-8222-222222222223', session_scope: 'standard' };
  const pendingApprove = await api.handle('smartboardApprove', { pairToken: created.body.pairToken }, pendingTeacherAuth, 'POST');
  assert.equal(pendingApprove.status, 403);
  assert.equal(pendingApprove.body.code, 'teacher_pending');

  // 6. Unverified email teacher is blocked with email_unverified
  const unverifiedAuth = { role: 'student', student_id: '22222222-2222-4222-8222-222222222225', session_scope: 'standard' };
  const unverifiedApprove = await api.handle('smartboardApprove', { pairToken: created.body.pairToken }, unverifiedAuth, 'POST');
  assert.equal(unverifiedApprove.status, 403);
  assert.equal(unverifiedApprove.body.code, 'email_unverified');

  // 7. Approved teacher approves via QR token
  const approved = await api.handle('smartboardApprove', { pairToken: created.body.pairToken }, phoneSession, 'POST');
  assert.equal(approved.status, 200);
  assert.equal(approved.body.ok, true);
  assert.equal(approved.body.sessionMinutes, SMARTBOARD_SESSION_MINUTES);

  // 8. Second phone / duplicate approval on the SAME code MUST fail with 409 already_used
  const duplicate = await api.handle('smartboardApprove', { manualCode: created.body.manualCode }, phoneSession, 'POST');
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.code, 'already_used');

  // 9. Creating board polls & claims scoped 60-minute smartboard tokens
  const claimed = await api.handle('smartboardPoll', {
    pairingId: created.body.pairingId,
    boardSecret: created.body.boardSecret,
  }, null, 'POST');
  assert.equal(claimed.status, 200);
  assert.equal(claimed.body.status, 'claimed');
  assert.ok(claimed.body.teacherToken);
  assert.ok(claimed.body.participant.token);

  // Verify issued sessions are strictly scoped to 'smartboard' and linked to pairingId
  const boardSessions = db.tables.portal_sessions.filter(s => s.smartboard_pairing_id === created.body.pairingId);
  assert.equal(boardSessions.length, 2);
  assert.ok(boardSessions.every(s => s.session_scope === 'smartboard'));

  // 10. Pair a SECOND board simultaneously via manual code using personal-with-teacher-grant session
  const board2 = await api.handle('smartboardCreate', { boardLabel: 'Akıllı Tahta 2' }, null, 'POST');
  const personalTeacherAuth = { role: 'student', student_id: '22222222-2222-4222-8222-222222222222', session_scope: 'standard' };
  const approve2 = await api.handle('smartboardApprove', { manualCode: board2.body.formattedCode }, personalTeacherAuth, 'POST');
  assert.equal(approve2.status, 200);
  const claim2 = await api.handle('smartboardPoll', {
    pairingId: board2.body.pairingId,
    boardSecret: board2.body.boardSecret,
  }, null, 'POST');
  assert.equal(claim2.body.status, 'claimed');

  // 11. Revoke Board 1 from Phone -> Board 1 sessions deleted, Board 2 & Phone session remain intact!
  const revoke1 = await api.handle('smartboardRevoke', { pairingId: created.body.pairingId }, phoneSession, 'POST');
  assert.equal(revoke1.status, 200);
  assert.equal(db.tables.portal_sessions.filter(s => s.smartboard_pairing_id === created.body.pairingId).length, 0);
  assert.equal(db.tables.portal_sessions.filter(s => s.smartboard_pairing_id === board2.body.pairingId).length, 2);
  assert.ok(db.tables.portal_sessions.some(s => s.id === 'phone-session-1'));

  // 12. Board 2 exits from the board itself -> Board 2 sessions deleted, Phone session still intact!
  const board2Auth = {
    role: 'teacher',
    teacher_id: '33333333-3333-4333-8333-333333333333',
    session_scope: 'smartboard',
    smartboard_pairing_id: board2.body.pairingId,
  };
  const revoke2 = await api.handle('smartboardRevoke', {}, board2Auth, 'POST');
  assert.equal(revoke2.status, 200);
  assert.equal(db.tables.portal_sessions.filter(s => s.smartboard_pairing_id === board2.body.pairingId).length, 0);
  assert.ok(db.tables.portal_sessions.some(s => s.id === 'phone-session-1'));
});

test('Expired QR pairing is rejected cleanly on inspect, approve, and poll', async () => {
  const { db, api, phoneSession } = makeHarness();
  const created = await api.handle('smartboardCreate', {}, null, 'POST');
  // Force expiry in the past
  db.tables.smartboard_pairings[0].expires_at = new Date(Date.now() - 1000).toISOString();

  const inspect = await api.handle('smartboardInspect', { pairToken: created.body.pairToken }, phoneSession, 'POST');
  assert.equal(inspect.body.pairing.status, 'expired');

  const approve = await api.handle('smartboardApprove', { pairToken: created.body.pairToken }, phoneSession, 'POST');
  assert.equal(approve.status, 410);
  assert.equal(approve.body.code, 'expired');

  const poll = await api.handle('smartboardPoll', {
    pairingId: created.body.pairingId,
    boardSecret: created.body.boardSecret,
  }, null, 'POST');
  assert.equal(poll.body.status, 'expired');
});

test('Server-side smartboard restrictions allow classroom games and block private/admin operations', () => {
  // Allowed classroom ops
  for (const op of [
    'oturumBilgisi', 'cikis', 'smartboardRevoke', 'smartboardSessionStatus',
    'kelimeHavuzuGetir', 'tumKelimeleriGetir', 'dersKonulariGetir', 'purchaseStatus',
    'kelimeCarkiBaslat', 'konuOyunBaslat', 'papiCardsStart', 'verifiedGameStart',
  ]) {
    assert.equal(smartboardOperationAllowed(op, {}), true, `Expected ${op} to be allowed`);
  }
  assert.equal(smartboardOperationAllowed('teacherPortalParticipant', { self: true }), true);
  assert.equal(smartboardOperationAllowed('teacherPortalParticipant', { guestName: 'Mavi Takım' }), true);

  // Blocked private/student/account/admin ops
  for (const op of [
    'teacherPortalStudentReport', 'teacherPortalClassAnalytics', 'teacherPortalStudentContact',
    'teacherPortalStudents', 'teacherPortalSyncStudents', 'teacherPortalAnnouncement',
    'teacherPortalAssignment', 'teacherPortalRubric', 'teacherPortalPerformance',
    'teacherPortalChangeCode', 'teacherPortalPersonalSession', 'teacherPortalList',
    'teacherPortalDecide', 'teacherPortalIssueCode', 'ogrenciSifreSifirla',
    'yoneticiOgrenciler', 'haftalikVeliRaporu', 'memberStatus', 'accountDeleteRequest',
  ]) {
    assert.equal(smartboardOperationAllowed(op, {}), false, `Expected ${op} to be blocked on smartboard`);
  }
  assert.equal(smartboardOperationAllowed('teacherPortalParticipant', { studentId: '22222222-2222-4222-8222-222222222226' }), false);
  assert.equal(smartboardOperationAllowed('teacherPortalAppearance', { save: true }), false);
});

test('Deep links, store URLs, and SQL migration security checks', () => {
  const aasa = JSON.parse(fs.readFileSync(path.join(ROOT, '.well-known/apple-app-site-association'), 'utf8'));
  const aasaPaths = aasa.applinks.details.flatMap(d => d.components.map(c => c['/']));
  assert.ok(aasaPaths.includes('/ingilizce/*'), 'AASA must cover /ingilizce/* for zero-update QR deep links');
  assert.ok(!aasaPaths.includes('/tahta'), 'AASA must NOT hijack /tahta smartboard browser screen');

  const manifest = fs.readFileSync(path.join(ROOT, 'android-app/android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.match(manifest, /android:pathPrefix="\/ingilizce"/);

  const indir = fs.readFileSync(path.join(ROOT, 'indir/index.html'), 'utf8');
  const phoneJs = fs.readFileSync(path.join(ROOT, 'ingilizce/tahta/phone-pair.js'), 'utf8');
  assert.ok(indir.includes('id6828143078') && phoneJs.includes('id6828143078'));
  assert.ok(indir.includes('com.dijimedu.ingilizce') && phoneJs.includes('com.dijimedu.ingilizce'));

  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261203010000_smartboard_pairing.sql'), 'utf8');
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on public\.smartboard_pairings from public, anon, authenticated/i);
  assert.match(sql, /for update/i);
  assert.match(sql, /security invoker/i);
  assert.equal(smartboardOps.size, 7);
});

test('teacher-portal-boot.js executes cleanly in smartboard mode without TDZ error and sets isolated session', async () => {
  const vm = await import('node:vm');
  const code = fs.readFileSync(path.join(ROOT, 'ingilizce/teacher-portal-boot.js'), 'utf8');
  const makeStore = (init = {}) => {
    const m = new Map(Object.entries(init));
    return {
      getItem: k => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: k => m.delete(k),
      clear: () => m.clear(),
      key: i => [...m.keys()][i] ?? null,
      get length() { return m.size; },
    };
  };
  const boardSession = {
    teacherToken: 'sb_teacher_tok_1234567890abcdef',
    name: 'Elif Öğretmen',
    participant: { token: 'sb_part_tok_1234567890abcdef', name: 'elif_preview' },
    playAsSelf: true,
    route: 'games',
    smartboard: true,
    pairingId: '11111111-1111-4111-8111-111111111111',
    boardExpiresAt: new Date(Date.now() + 3600000).toISOString(),
  };
  const ls = makeStore();
  const ss = makeStore({ dm_tp_session: JSON.stringify(boardSession) });
  const classes = new Set();
  const sandbox = {
    URL,
    URLSearchParams,
    AbortController,
    setTimeout: () => 1,
    clearTimeout: () => {},
    setInterval: () => 1,
    location: { search: '?ogretmen=1&tahta=1', hash: '', pathname: '/ingilizce/', href: 'https://app.dijimedu.com/ingilizce/?ogretmen=1&tahta=1', replace() {}, assign() {} },
    history: { replaceState() {} },
    localStorage: ls,
    sessionStorage: ss,
    document: {
      readyState: 'complete',
      hidden: false,
      documentElement: { classList: { add: c => classes.add(c), remove: c => classes.delete(c) } },
      head: { append() {} },
      body: { append() {} },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', setAttribute() {} }),
      addEventListener() {},
    },
    addEventListener() {},
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }),
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);

  assert.equal(sandbox.dmTeacherPortalMode, true);
  assert.equal(sandbox.dmSmartboardMode, true);
  assert.equal(classes.has('dm-smartboard-mode'), true);
  assert.equal(sandbox.localStorage.getItem('ing_oturumAcik'), 'true');
  assert.equal(sandbox.localStorage.getItem('ing_token'), 'sb_part_tok_1234567890abcdef');
  // Real localStorage must NOT persist smartboard sessions
  assert.equal(ls.getItem('dm_teacher_sessions_v1'), null);
});
