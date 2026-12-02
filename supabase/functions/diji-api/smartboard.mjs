import { isDemoTeacherGrant } from './demo-account.ts';

export const SMARTBOARD_QR_TTL_SECONDS = 120; // 2 minutes
export const SMARTBOARD_SESSION_MINUTES = 60; // 60 minutes
export const SMARTBOARD_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const smartboardOps = new Set([
  'smartboardCreate',
  'smartboardPoll',
  'smartboardInspect',
  'smartboardApprove',
  'smartboardListActive',
  'smartboardRevoke',
  'smartboardSessionStatus',
]);

// Operations allowed for a smartboard-scoped teacher session.
// Student reports, contact details, messages, assignments, announcements,
// account settings, and admin tools are explicitly excluded and rejected with 403.
const SMARTBOARD_TEACHER_ALLOWED_OPS = new Set([
  '',
  'oturumBilgisi',
  'cikis',
  'smartboardRevoke',
  'smartboardSessionStatus',
  'teacherPortalParticipant',
  'teacherPortalAppearance',
  'purchaseStatus',
  'publicCatalogVersion',
  'kelimeleriGetir',
  'kelimeHavuzuGetir',
  'tumKelimeleriGetir',
  'kelimelerGetir',
  'kategorileriGetir',
  'dogruYanlisSorulariGetir',
  'etkinlikTanimlariGetir',
  'konusmaEsAnlamlarGetir',
  'dersKonulariGetir',
  'dersKonuDetayGetir',
  'iletisimDurumu',
  'enerjiDurumuGetir',
  'enerjiDegistir',
  'ekonomi',
  'ekVeriGetir',
  'kelimeCarkiBaslat',
  'kelimeCarkiCevir',
  'kelimeCarkiCevap',
  'kelimeCarkiBitir',
  'kelimeCarkiDurum',
  'kelimeCarkiSiralama',
]);

export function smartboardOperationAllowed(op, body = {}) {
  if (SMARTBOARD_TEACHER_ALLOWED_OPS.has(op)) {
    if (op === 'teacherPortalAppearance' && body.save === true) return false;
    if (op === 'teacherPortalParticipant' && body.studentId) return false;
    if (op === 'ekVeriGetir' && !['yo', 'seviye', 'oyun'].includes(String(body.anahtar || ''))) return false;
    if (op === 'ekonomi' && !['durum', 'oyunGiris', 'enerjiHarca', 'jokerKullan'].includes(String(body.is || ''))) return false;
    return true;
  }
  return (
    /^(verifiedGame(Start|Answer|Status)|mola(Durum|Baslat|Bitir|Siralama|BolumGec)|konuOyun(Baslat|Cevap|Bitir|Durum|Siralama)|papi(Kart|Cards)|wheel|papiWheel|ralli)/.test(op) ||
    /^(kelime|jeopardy|bosluk|hafiza|yagmur|asmaca|kelimebul|eslestirme|tren|dikte|cumle|harfBahcesi|canavar|kule|fener|konusma).*(LiderlikKaydet|LiderlikGetir|LiderlikTumunuGetir|Liderlik)$/.test(op)
  );
}

export function normalizeManualCode(raw) {
  const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length !== 6) return '';
  for (const ch of cleaned) {
    if (!SMARTBOARD_CODE_ALPHABET.includes(ch)) return '';
  }
  return cleaned;
}

export function formatManualCode(code) {
  const clean = normalizeManualCode(code);
  return clean ? clean.slice(0, 3) + '-' + clean.slice(3) : '';
}

function randomFromAlphabet(length) {
  const chars = SMARTBOARD_CODE_ALPHABET;
  const maxValid = Math.floor(256 / chars.length) * chars.length;
  let out = '';
  while (out.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
    for (const b of bytes) {
      if (b < maxValid && out.length < length) {
        out += chars[b % chars.length];
      }
    }
  }
  return out;
}

function randomToken(bytesLen = 24) {
  const bytes = crypto.getRandomValues(new Uint8Array(bytesLen));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sanitizeBoardLabel(raw) {
  const text = String(raw || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 64);
  return text || 'Akıllı Tahta';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAIR_TOKEN_RE = /^[A-Za-z0-9_-]{24,96}$/;

export function smartboardAPI(deps) {
  const { db, json, hash, hashPassword, issueSession, codeKey } = deps;
  const fail = (mesaj, status = 400, extra = {}) => json({ ok: false, mesaj, ...extra }, status);
  const tokenHash = value => hash((codeKey || '') + '|smartboard-pair|' + value);
  const codeHash = value => hash((codeKey || '') + '|smartboard-code|' + value);
  const secretHash = value => hash((codeKey || '') + '|smartboard-secret|' + value);

  const branchAllowed = grant => !!grant && (!grant.student_id || grant.branch_status === 'english' || isDemoTeacherGrant(grant));

  // Resolve whether the authenticated caller has full, verified English teacher authority.
  // Supports both an active teacher portal session AND a personal learner session linked
  // to an approved, verified English teacher grant (same rules as teacherPortalEnter).
  async function resolveTeacherEligibility(a) {
    if (!a) {
      return { loggedIn: false, eligible: false, reason: 'login_required' };
    }
    if (a.session_scope === 'smartboard') {
      return { loggedIn: true, eligible: false, reason: 'smartboard_cannot_approve' };
    }
    if (a.role === 'teacher' && a.teacher_id) {
      if (!a.teacher_portal_access_id) {
        // Owner admin direct session: look up owner grant
        const ownerGrant = await db.from('teacher_portal_access')
          .select('*').eq('teacher_id', a.teacher_id).is('student_id', null).eq('state', 'approved').maybeSingle();
        if (ownerGrant.error) throw ownerGrant.error;
        if (!ownerGrant.data) return { loggedIn: true, eligible: false, reason: 'not_teacher' };
        return {
          loggedIn: true,
          eligible: true,
          mode: 'teacher_session',
          teacherId: a.teacher_id,
          teacherName: a.ogretmenAdi || a.ogretmenKullanici || 'Öğretmen',
          accessId: ownerGrant.data.id,
          accessVersion: ownerGrant.data.version,
          studentId: null,
        };
      }
      const grantRes = await db.from('teacher_portal_access')
        .select('*').eq('id', a.teacher_portal_access_id).eq('state', 'approved').maybeSingle();
      if (grantRes.error) throw grantRes.error;
      const g = grantRes.data;
      if (!g || g.version !== a.teacher_portal_version || !branchAllowed(g)) {
        return { loggedIn: true, eligible: false, reason: 'not_teacher' };
      }
      return {
        loggedIn: true,
        eligible: true,
        mode: 'teacher_session',
        teacherId: a.teacher_id,
        teacherName: a.ogretmenAdi || a.ogretmenKullanici || 'Öğretmen',
        accessId: g.id,
        accessVersion: g.version,
        studentId: g.student_id || null,
      };
    }

    if (a.role === 'student' && a.student_id && !a.teacher_portal_access_id) {
      const [studentRes, grantRes] = await Promise.all([
        db.from('students').select('id,username,full_name,email_verified_at,status,frozen_at').eq('id', a.student_id).maybeSingle(),
        db.from('teacher_portal_access').select('*').eq('student_id', a.student_id).maybeSingle(),
      ]);
      if (studentRes.error) throw studentRes.error;
      if (grantRes.error) throw grantRes.error;
      const student = studentRes.data;
      const g = grantRes.data;
      const accountName = student?.full_name || student?.username || '';
      if (!student || student.status !== 'approved' || student.frozen_at) {
        return { loggedIn: true, eligible: false, reason: 'account_inactive', accountName };
      }
      if (!g || (!g.teacher_id && ['rejected', 'revoked'].includes(g.state)) || g.branch_status === 'other') {
        return { loggedIn: true, eligible: false, reason: 'not_teacher', accountName };
      }
      if (g.state === 'pending') {
        return {
          loggedIn: true,
          eligible: false,
          reason: 'teacher_pending',
          accountName,
          emailVerified: !!student.email_verified_at,
        };
      }
      if (g.state !== 'approved' || !g.teacher_id) {
        return { loggedIn: true, eligible: false, reason: 'not_teacher', accountName };
      }
      if (g.branch_status === 'pending' && !isDemoTeacherGrant(g)) {
        return { loggedIn: true, eligible: false, reason: 'branch_pending', accountName };
      }
      if (!student.email_verified_at && !isDemoTeacherGrant(g)) {
        return { loggedIn: true, eligible: false, reason: 'email_unverified', accountName };
      }
      const teacherRes = await db.from('teachers').select('id,username,full_name,active,frozen_at').eq('id', g.teacher_id).maybeSingle();
      if (teacherRes.error) throw teacherRes.error;
      const t = teacherRes.data;
      if (!t || !t.active || t.frozen_at) {
        return { loggedIn: true, eligible: false, reason: 'teacher_inactive', accountName };
      }
      return {
        loggedIn: true,
        eligible: true,
        mode: 'personal_teacher',
        teacherId: t.id,
        teacherName: t.full_name || t.username || accountName || 'Öğretmen',
        accountName,
        accessId: g.id,
        accessVersion: g.version,
        studentId: student.id,
      };
    }

    return { loggedIn: true, eligible: false, reason: 'not_teacher' };
  }

  async function lookupPairing(body) {
    const rawToken = String(body.pairToken || '').trim();
    const rawCode = normalizeManualCode(body.manualCode || body.code || '');
    if (rawToken) {
      if (!PAIR_TOKEN_RE.test(rawToken)) return null;
      const pHash = await tokenHash(rawToken);
      const r = await db.from('smartboard_pairings')
        .select('id,board_label,status,expires_at,approved_at,board_expires_at')
        .eq('pair_token_hash', pHash)
        .maybeSingle();
      if (r.error) throw r.error;
      return r.data ? { row: r.data, pairTokenHash: pHash, manualCodeHash: null } : null;
    }
    if (rawCode) {
      const cHash = await codeHash(rawCode);
      const r = await db.from('smartboard_pairings')
        .select('id,board_label,status,expires_at,approved_at,board_expires_at')
        .eq('manual_code_hash', cHash)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (r.error) throw r.error;
      return r.data ? { row: r.data, pairTokenHash: null, manualCodeHash: cHash } : null;
    }
    return null;
  }

  function effectivePairingStatus(row) {
    if (!row) return 'not_found';
    if (row.status === 'pending' && Date.parse(row.expires_at) <= Date.now()) return 'expired';
    return row.status;
  }

  return {
    async handle(op, b, a, method) {
      if (!smartboardOps.has(op)) return null;
      if (method !== 'POST') return fail('POST gerekli.', 405);

      // 1. Smartboard creates a fresh 2-minute QR + manual code pairing
      if (op === 'smartboardCreate') {
        const boardLabel = sanitizeBoardLabel(b.boardLabel);
        const pairToken = randomToken(24);
        const boardSecret = randomToken(24);
        const pHash = await tokenHash(pairToken);
        const sHash = await secretHash(boardSecret);
        const expiresAt = new Date(Date.now() + SMARTBOARD_QR_TTL_SECONDS * 1000).toISOString();

        for (let attempt = 0; attempt < 8; attempt++) {
          const manualCode = randomFromAlphabet(6);
          const cHash = await codeHash(manualCode);
          const ins = await db.from('smartboard_pairings').insert({
            pair_token_hash: pHash,
            manual_code_hash: cHash,
            board_secret_hash: sHash,
            board_label: boardLabel,
            status: 'pending',
            expires_at: expiresAt,
          }).select('id,expires_at').single();

          if (ins.error) {
            if (ins.error.code === '23505') continue;
            throw ins.error;
          }

          return json({
            ok: true,
            pairingId: ins.data.id,
            pairToken,
            manualCode,
            formattedCode: formatManualCode(manualCode),
            boardSecret,
            qrUrl: 'https://app.dijimedu.com/ingilizce/tahta/?p=' + encodeURIComponent(pairToken),
            manualUrl: 'https://app.dijimedu.com/ingilizce/tahta/',
            expiresAt: ins.data.expires_at,
            ttlSeconds: SMARTBOARD_QR_TTL_SECONDS,
          });
        }
        return fail('Tahta kodu oluşturulamadı. Tekrar dene.', 503);
      }

      // 2. Smartboard polls & atomically claims once approved by phone
      if (op === 'smartboardPoll') {
        const pairingId = String(b.pairingId || '').trim();
        const boardSecret = String(b.boardSecret || '').trim();
        if (!UUID_RE.test(pairingId) || !PAIR_TOKEN_RE.test(boardSecret)) {
          return fail('Geçersiz tahta oturum bilgisi.', 400);
        }
        const sHash = await secretHash(boardSecret);
        const claimed = await db.rpc('dm_smartboard_claim', {
          p_pairing_id: pairingId,
          p_board_secret_hash: sHash,
          p_session_minutes: SMARTBOARD_SESSION_MINUTES,
        });
        if (claimed.error) throw claimed.error;
        const res = claimed.data;
        if (!res || res.ok !== true) {
          const code = res?.code || 'unknown';
          if (code === 'pending') {
            return json({ ok: true, status: 'pending', expiresAt: res.expiresAt });
          }
          if (code === 'expired' || code === 'revoked' || code === 'already_claimed') {
            return json({ ok: true, status: code });
          }
          return fail('Bu tahta eşleştirmesi doğrulanamadı.', 403, { code: 'unauthorized' });
        }

        // Re-verify teacher grant & teacher account right before issuing smartboard tokens
        const [grantRes, teacherRes] = await Promise.all([
          db.from('teacher_portal_access').select('*').eq('id', res.accessId).eq('state', 'approved').maybeSingle(),
          db.from('teachers').select('id,username,full_name,active,frozen_at').eq('id', res.teacherId).maybeSingle(),
        ]);
        if (grantRes.error) throw grantRes.error;
        if (teacherRes.error) throw teacherRes.error;
        const g = grantRes.data;
        const t = teacherRes.data;
        if (!g || !t || !t.active || t.frozen_at || g.version !== res.accessVersion || !branchAllowed(g)) {
          await db.rpc('dm_smartboard_revoke', { p_pairing_id: pairingId, p_teacher_id: res.teacherId, p_actor: 'expired' });
          return fail('Öğretmen yetkisi artık aktif değil.', 403, { code: 'teacher_inactive' });
        }

        const boardTtlMs = SMARTBOARD_SESSION_MINUTES * 60000;
        const boardExpiresAt = res.boardExpiresAt || new Date(Date.now() + boardTtlMs).toISOString();
        const scopeCtx = {
          teacher_portal_access_id: g.id,
          teacher_portal_version: g.version,
          session_scope: 'smartboard',
          smartboard_pairing_id: pairingId,
          expires_at_override: boardExpiresAt,
        };

        const teacherToken = await issueSession('teacher', undefined, t.id, scopeCtx);

        // Create/reuse isolated preview participant for classroom games (no energy/wallet mutation)
        let selfName = String(t.username || 'Öğretmen').slice(0, 32);
        if (selfName.length < 3) selfName = 'Öğretmen ' + selfName;
        const guestRes = await db.rpc('dm_teacher_portal_guest', {
          grant_id: g.id,
          guest_alias: selfName,
          is_preview: true,
          secret_hash: await hashPassword(crypto.randomUUID()),
        });
        if (guestRes.error) throw guestRes.error;
        const guestStudentRes = await db.from('students').select('id,username').eq('id', guestRes.data).single();
        if (guestStudentRes.error) throw guestStudentRes.error;
        const participantToken = await issueSession('student', guestStudentRes.data.id, undefined, scopeCtx);

        return json({
          ok: true,
          status: 'claimed',
          pairingId,
          boardLabel: res.boardLabel || 'Akıllı Tahta',
          boardExpiresAt,
          teacherToken,
          name: t.full_name || t.username,
          teacherUsername: t.username,
          participant: {
            token: participantToken,
            name: guestStudentRes.data.username,
            preview: true,
            self: true,
            displayName: selfName,
          },
        });
      }

      // 3. Phone inspects pairing status + caller eligibility
      if (op === 'smartboardInspect') {
        const authInfo = await resolveTeacherEligibility(a);
        const found = await lookupPairing(b);
        if (!found) {
          return json({
            ok: true,
            pairing: { status: 'not_found' },
            auth: authInfo,
          });
        }
        const status = effectivePairingStatus(found.row);
        return json({
          ok: true,
          pairing: {
            id: found.row.id,
            status,
            boardLabel: found.row.board_label,
            expiresAt: found.row.expires_at,
          },
          auth: authInfo,
        });
      }

      // 4. Phone approves pairing (requires verified English teacher authority)
      if (op === 'smartboardApprove') {
        const authInfo = await resolveTeacherEligibility(a);
        if (!authInfo.loggedIn) {
          return fail('Tahtayı açmak için öğretmen hesabınla giriş yapmalısın.', 401, { code: 'login_required' });
        }
        if (!authInfo.eligible) {
          const messages = {
            teacher_pending: 'Öğretmen başvurun henüz onay bekliyor. Yönetici onayı ve e-posta doğrulaması tamamlanınca tahtayı açabilirsin.',
            branch_pending: 'Önce kişisel hesabından İngilizce öğretmeni branş onayını tamamlamalısın.',
            email_unverified: 'Tahtayı açmak için önce kişisel e-posta adresini doğrulamalısın.',
            smartboard_cannot_approve: 'Tahta oturumu başka bir tahtayı onaylayamaz. Kendi telefonundan onayla.',
          };
          return fail(
            messages[authInfo.reason] || 'Bu hesapta öğretmen yetkisi yok. Öğretmen hesabıyla giriş yap veya Öğretmen Olarak Üye Ol.',
            403,
            { code: authInfo.reason || 'not_teacher' }
          );
        }

        const found = await lookupPairing(b);
        if (!found) {
          return fail('Tahta kodu bulunamadı. Tahtadaki güncel kodu kontrol edip tekrar dene.', 404, { code: 'not_found' });
        }

        const approved = await db.rpc('dm_smartboard_approve', {
          p_pair_token_hash: found.pairTokenHash,
          p_manual_code_hash: found.manualCodeHash,
          p_teacher_id: authInfo.teacherId,
          p_access_id: authInfo.accessId,
          p_access_version: authInfo.accessVersion,
          p_student_id: authInfo.studentId,
        });
        if (approved.error) throw approved.error;
        const res = approved.data;
        if (!res || res.ok !== true) {
          const code = res?.code || 'unknown';
          if (code === 'already_used') {
            return fail('Bu tahta kodu zaten kullanıldı. Tahtadaki güncel QR kodu okut.', 409, { code });
          }
          if (code === 'expired') {
            return fail('Bu QR kodunun süresi doldu. Tahtadaki güncel QR kodu tekrar okut.', 410, { code });
          }
          if (code === 'revoked') {
            return fail('Bu tahta bağlantısı iptal edilmiş. Tahtadaki yeni kodu okut.', 410, { code });
          }
          return fail('Tahta kodu doğrulanamadı.', 400, { code });
        }

        return json({
          ok: true,
          pairingId: res.pairingId,
          boardLabel: res.boardLabel || 'Akıllı Tahta',
          teacherName: authInfo.teacherName,
          sessionMinutes: SMARTBOARD_SESSION_MINUTES,
        });
      }

      // 5. Phone lists teacher's currently active smartboard sessions
      if (op === 'smartboardListActive') {
        const authInfo = await resolveTeacherEligibility(a);
        if (!authInfo.eligible) {
          return fail('Aktif tahtaları görmek için öğretmen yetkisi gerekli.', 403);
        }
        const nowIso = new Date().toISOString();
        const r = await db.from('smartboard_pairings')
          .select('id,board_label,status,approved_at,claimed_at,board_expires_at')
          .eq('approved_teacher_id', authInfo.teacherId)
          .in('status', ['approved', 'claimed'])
          .or(`board_expires_at.gt.${nowIso},and(status.eq.approved,approved_at.gt.${new Date(Date.now() - 180000).toISOString()})`)
          .order('created_at', { ascending: false })
          .limit(20);
        if (r.error) throw r.error;
        return json({
          ok: true,
          items: (r.data || []).map(row => ({
            id: row.id,
            boardLabel: row.board_label,
            status: row.status,
            claimedAt: row.claimed_at || row.approved_at,
            expiresAt: row.board_expires_at,
          })),
        });
      }

      // 6. Revoke a specific smartboard session (from either the board itself OR the teacher's phone)
      if (op === 'smartboardRevoke') {
        if (!a) return fail('Oturum gerekli.', 401);
        let targetPairingId = String(b.pairingId || '').trim();
        let actor = 'phone';
        let ownerTeacherId = null;

        if (a.session_scope === 'smartboard') {
          targetPairingId = a.smartboard_pairing_id || targetPairingId;
          actor = 'board';
          ownerTeacherId = a.teacher_id || null;
        } else {
          const authInfo = await resolveTeacherEligibility(a);
          if (!authInfo.eligible) return fail('Bu işlem için öğretmen yetkisi gerekli.', 403);
          ownerTeacherId = authInfo.teacherId;
        }

        if (!UUID_RE.test(targetPairingId)) {
          return fail('Geçerli tahta oturumu seçilmedi.', 400);
        }

        const rev = await db.rpc('dm_smartboard_revoke', {
          p_pairing_id: targetPairingId,
          p_teacher_id: ownerTeacherId,
          p_actor: actor,
        });
        if (rev.error) throw rev.error;
        if (!rev.data?.ok) {
          return fail('Bu tahta oturumu kapatılamadı.', rev.data?.code === 'forbidden' ? 403 : 404);
        }
        return json({ ok: true, pairingId: targetPairingId, revoked: true });
      }

      // 7. Smartboard heartbeat to detect remote revocation or expiry cleanly
      if (op === 'smartboardSessionStatus') {
        if (!a || a.session_scope !== 'smartboard' || !a.smartboard_pairing_id) {
          return fail('Akıllı tahta oturumu sona erdi.', 401, { code: 'ended' });
        }
        const remainingSeconds = Math.max(0, Math.floor((Date.parse(a.expires_at) - Date.now()) / 1000));
        return json({
          ok: true,
          active: remainingSeconds > 0,
          pairingId: a.smartboard_pairing_id,
          expiresAt: a.expires_at,
          remainingSeconds,
        });
      }

      return fail('İşlem desteklenmiyor.');
    },
  };
}
