const base = Deno.env.get('SUPABASE_URL') ?? '';
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};
const launchAt = Date.parse('2026-12-13T16:00:00+03:00');
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers});
const invalid = (message: string, status: number) => json({ok: false, message}, status);

async function rest(path: string, body?: unknown) {
  const response = await fetch(base + '/rest/v1/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw Error('Database returned ' + response.status);
  return response.json();
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
  if (request.method !== 'POST') return invalid('POST gerekli.', 405);
  try {
    const raw = await request.text();
    if (raw.length > 2048) return invalid('Geçersiz istek.', 400);
    let body;
    try { body = JSON.parse(raw); } catch { return invalid('Geçersiz istek.', 400); }
    if (typeof body?.t !== 'string' || body.t.length < 20 || body.t.length > 400) {
      return invalid('Kişisel öğrenci hesabına giriş yap.', 401);
    }
    const {op, runId, questionId, pick} = body;
    if (!['status', 'start', 'answer', 'classroom'].includes(op) || (['start', 'answer'].includes(op) && !uuid.test(runId)) ||
        (op === 'answer' && (!uuid.test(questionId) || (pick !== 0 && pick !== 1)))) {
      return invalid('Geçersiz işlem.', 400);
    }
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.t));
    const hash = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const [session] = await rest('portal_sessions?token_hash=eq.' + hash +
      '&select=student_id,teacher_id,role,expires_at,teacher_portal_access_id,session_scope&limit=1');
    if (op === 'classroom') {
      if (session?.role !== 'teacher' || !uuid.test(session.teacher_id) ||
          !(Date.parse(session.expires_at) > Date.now())) return invalid('Öğretmen oturumuna giriş yap.', 401);
      if (Date.now() < launchAt) return invalid('Sınıf oyunu 13 Aralık saat 16.00’da açılır.', 403);
      const words = await rest('teacher_grade7_word_bank?active=eq.true&class_no=eq.7' +
        '&select=class_no,unit_no,english,turkish&order=unit_no,english&limit=1000');
      return json({ok: true, words, serverNow: new Date().toISOString()});
    }
    if (session?.role !== 'student' || session.teacher_portal_access_id || session.session_scope === 'smartboard' ||
        !uuid.test(session.student_id) || Date.parse(session.expires_at) <= Date.now()) {
      return invalid('Kişisel öğrenci hesabına giriş yap.', 401);
    }
    return json(await rest('rpc/dm_kartopu_play', {
      p_actor: session.student_id, p_op: op, p_run: op === 'status' ? null : runId,
      p_question: op === 'answer' ? questionId : null, p_pick: op === 'answer' ? pick : null,
    }));
  } catch (error) {
    console.error('Kartopu isteği', error instanceof Error ? error.message : 'Unknown error');
    return invalid('Bağlantı sorunu. Tekrar dene.', 503);
  }
});
