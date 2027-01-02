import {gradeListenPick,assignmentKind,contentAssignment,publicAssignmentPayload,storyAssignmentCompleted,studentAssignments} from './homework-content.mjs';
import {worksheetPublic,gradeWorksheet} from './worksheet-homework.mjs';
import {parentCenterAPI} from './parent-center.mjs';
import {adminEmailAPI} from './admin-email.mjs';
import {iosAdRewards} from './ios-ad-rewards.mjs';
import iosAdItems from './progression-shop.json' with {type:'json'};
import {isClassCode,classCodeCheck} from './class-code.mjs';
import {lessonPayload} from './lesson-payload.mjs';
import {deltaReads} from './delta-reads.mjs';
import {wordPayload} from './word-payload.mjs';
import {announcementsAPI,announcementTargets} from './announcements-api.mjs';
import {isClassroomGuest,memberStudents} from './classroom-identity.mjs';
import {teacherApplicationKey,teacherPortalAPI,portalOps,portalOperationAllowed} from './teacher-portal.mjs';
import {smartboardAPI,smartboardOps,smartboardOperationAllowed} from './smartboard.mjs';
import {routeExplorationAPI} from './route-exploration.mjs';
import {routeGraduationsAPI} from './route-graduations.mjs';
import {completeLessonAssignments,assignmentBelongs} from './assignment-completion.mjs';
import graduationCatalog from './graduation-catalog.json' with {type:'json'};
import {moderationIssue} from './content-moderation.mjs';
import {socialSafetyAPI} from './social-safety.mjs';
import {normalizeLearnerProfile,learnerClass,saveLearnerProfile,seedLearningRoute} from './learner-profile.mjs';
import {requireSafePassword,PasswordPolicyError} from './password-security.mjs';
import {verifiedGamesAPI} from './verified-games.mjs';
import {retiredStudentOperation} from './student-game-retirement.mjs';
import {soloLevelsAPI} from './solo-levels.mjs';
import {validateRegistrationEmail} from './registration-email.mjs';
import {gradeStudyQuiz,studyTier,recoveryQuestions} from './fair-study.mjs';
import {DEMO_ID,DEMO_USER,isDemo,isDemoTeacherGrant,DEMO_BLOCKED,publicParticipant} from './demo-account.ts';
import { FEATURES } from './feature-catalog.ts';
import { memberToolsAPI } from './member-tools-api.ts';
import { storyAPI } from './story-api.ts';
import { topicGamesAPI } from './topic-games-api.ts';
import { breakGamesAPI } from './break-games-api.ts';
import { wordWheelAPI } from './word-wheel-api.ts';
import './score-rules.js';
import { readBatch, contentCache } from './request-budget.ts';
import {readJsonBounded,anonymousBudgets,authenticatedBudgets,protectStudentState,reservedStudentKey,dailyGoalCredit} from './security-guards.mjs';
import { progressionAPI } from './progression-api.ts';
import { onboardingAPI } from './onboarding-api.ts';
import { adminStudentsAPI } from './admin-students-api.ts';
import { contactPolicyAPI } from './contact-policy-api.ts';
// =====================================================================
// DİJİ-MEDU API — Supabase Edge Function (YAMALI SÜRÜM v4.6)
// Yamalar "[YAMA n]" / "[v4.x]" etiketiyle işaretlidir. İşlem adları ve cevap
// biçimleri önceki sürümle aynıdır.
// v4.8: altın, dondurucu, karakter ve enerji paketi sunucuda; ödev oyunu enerji harcamaz.
// v4.7: e-postayla şifre yenileme, takma adlı kayıt, giriş yapmışken şifre değiştirme.
// v4.6: hile açıkları kapatıldı, öğretmen değerlendirmeleri gizlendi,
//       şifre sıfırlamaya e-posta eklendi, ödev cezasına tatil ve katılım
//       tarihi eklendi, kişisel bilgiler eklendi, çalışmayan kopya kodlar silindi.
// =====================================================================
import { releaseAPI } from './release-api.ts';
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-diji-token, x-diji-import, x-diji-otomasyon",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Max-Age": "86400"
};

const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
const adminKey = secretKeys.default;
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, adminKey);
const verifiedGames=verifiedGamesAPI(supabase,json);
const story = storyAPI(supabase,json);
const wordWheel = wordWheelAPI(supabase,json);
const topicGames = topicGamesAPI(supabase,json);
const breakGames = breakGamesAPI(supabase,json);
const papiCards = papiCardsAPI(supabase,json);
const release = releaseAPI(supabase,json);
const progression = progressionAPI(supabase,json,adminKey,{
  updateEconomy:ekonomiGuncelle, readWallet:async (id:string)=>(await yoOku(id)).y
});
const cachedContent = contentCache(json);
const transferDelta=deltaReads();
const transferScope=(a:any)=>[a.role,a.student_id||a.teacher_id,a.teacher_portal_access_id||''].join(':');
async function publicWords(req:Request,compact:boolean){
 return cachedContent(req,compact?'words:compact-v1':'words',async()=>{
  const data=await hepsiniGetir(()=>supabase.from('word_bank').select('class_no,unit_no,english,turkish,extra').eq('active',true).order('class_no').order('unit_no').order('english'));
  return wordPayload(data,compact);
 });
}
async function publicLesson(req:Request,level:string,category:string,topic:string){
 return cachedContent(req,JSON.stringify([level,category,topic]),async()=>{
  const {data,error}=await supabase.from('lesson_topics').select('content').eq('level',level).eq('category',category).eq('topic_name',topic).maybeSingle();if(error)throw error;
  return lessonPayload(data?.content);
 });
}
const studentManagement = adminStudentsAPI(supabase,json,hashPassword,{verifyPassword,hash:sha256,attempts:denemeSay,audit:denemeYaz});
const contacts = contactPolicyAPI(supabase,json);
const announcements=announcementsAPI(supabase,json);
const myWorld = myWorldAPI(supabase,json);
const socialSafety=socialSafetyAPI({db:supabase,json,hash:sha256,hashPassword,verifyPassword,queue:kuyrugaEkle});

const OGRENCI_OTURUM_GUN = 30;
const OGRETMEN_OTURUM_SAAT = 8;           // [YAMA 1] öğretmen oturumu 30 gün değil 8 saat

/* [v4.6] Hile sınırları (Supabase → Edge Functions → Secrets ile değiştirilebilir) */
const GUNLUK_ALTIN_TAVAN = Number(Deno.env.get("GUNLUK_ALTIN_TAVAN") || 2000);       // öğrencinin bir günde kazanabileceği en fazla altın
const GUNLUK_XP_TAVAN = Number(Deno.env.get("GUNLUK_XP_TAVAN") || 10000);            // bir günde kazanılabilecek en fazla lig XP'si
const LIDERLIK_BONUS_GUNLUK = Number(Deno.env.get("LIDERLIK_BONUS_GUNLUK") || 3);    // liderlik bonusuyla günde en fazla kaç ders puanı
const OGRENCI_SIFRE_MIN = 6;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer", "X-Frame-Options":"DENY" }
  });
}

function b64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
function unb64(s: string) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function hex(bytes: Uint8Array) {
  return Array.from(bytes).map(x => x.toString(16).padStart(2, "0")).join("");
}
async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
async function hashPassword(password: string) {
  await requireSafePassword(password);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" }, key, 256);
  return "pbkdf2$210000$" + b64(salt) + "$" + b64(new Uint8Array(bits));
}
async function verifyPassword(password: string, stored: string) {
  try {
    const p = String(stored || "").split("$");
    if (p.length !== 4 || p[0] !== "pbkdf2") return false;
    const iterations = Number(p[1]);
    const salt = unb64(p[2]);
    const expected = unb64(p[3]);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, expected.length * 8));
    if (bits.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ expected[i];
    return diff === 0;
  } catch (_) { return false; }
}
function val(body: any, q: URLSearchParams, key: string, fallback = "") {
  return body?.[key] !== undefined ? body[key] : (q.get(key) ?? fallback);
}
function num(v: any, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
function bool(v: any) {
  return v === true || v === "true" || v === 1 || v === "1" || v === "evet";
}
function arr(v: any) {
  return Array.isArray(v) ? v : [];
}
function encName(v: string) {
  return String(v || "").trim().toLocaleLowerCase("tr");
}
// Çoklu sınıf: önce sınıf kodu, yoksa eski öğretmen kodu. Sınıf tablosu yoksa/hata verirse eski akış aynen sürer.
async function kodlaOgretmen(kod: string, alan = "id,email,full_name,username,active"): Promise<{ ogretmen: any; sinif: any }> {
  if (!kod) return { ogretmen: null, sinif: null };
  if (isClassCode(kod)) {
    const r = await supabase.rpc("dm_class_resolve_code", { p_code: kod });
    if (!r.error && r.data?.teacherId) {
      const t = (await supabase.from("teachers").select(alan).eq("id", r.data.teacherId).maybeSingle()).data;
      if (t) return { ogretmen: t, sinif: r.data };
    }
  }
  return { ogretmen: (await supabase.from("teachers").select(alan).ilike("invite_code", kod).limit(1)).data?.[0] || null, sinif: null };
}
// [YAMA 2] ilike içinde % ve _ joker karakterdir; kullanıcı adında kaçırılmalı
function likeKacir(s: string) {
  return String(s || "").trim().replace(/[\\%_]/g, m => "\\" + m);
}
function temizMetin(v: any, max = 500) {
  return String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);
}
function bugunBasi() {
  const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString();
}
function trBugun() {
  return new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);   // İstanbul tarihi
}
/* İstemcinin istediği küçük ödüller (odulTalep, "hediye" enerjisi) yalnız öğrenci bugün
   sunucunun doğruladığı bir öğrenme etkinliği yaptıysa verilir: doğrulanmış oyun ödülü,
   ders sonucu, parkur sorusu ya da seviye tamamlama. */
async function bugunOgrendiMi(sid: string): Promise<boolean> {
  const bas = trBugun() + "T00:00:00+03:00";
  const say = async (tablo: string, zaman: string, ek?: (q: any) => any) => {
    let q = supabase.from(tablo).select("student_id", { count: "exact", head: true }).eq("student_id", sid).gte(zaman, bas);
    if (ek) q = ek(q);
    const { count, error } = await q;
    return !error && (count || 0) > 0;
  };
  return (await say("dm_parkur_question_ledger", "created_at", q => q.eq("answered", true)))
    || (await say("dm_game_reward_runs", "created_at"))
    || (await say("dm_lesson_fair_runs", "created_at"))
    || (await say("level_completions", "completed_at"))
    || await (async () => {   // Öğrenme Yolum ilk cevapları öğrenciyi "s:<id>" anahtarıyla tutar
      const { count, error } = await supabase.from("dm_thematic_first_answers").select("actor_key", { count: "exact", head: true }).eq("actor_key", "s:" + sid).gte("created_at", bas);
      return !error && (count || 0) > 0;
    })();
}

// ---------------------------------------------------------------------
// Deneme sınırı (kaba kuvvet koruması): audit_logs üzerinden sayılır
// ---------------------------------------------------------------------
async function denemeSay(operation: string, target: string, dakika: number, forLogin = false) {
  const { count, error } = await supabase.from("audit_logs").select("id", { count: "exact", head: true })
    .eq("operation", operation).eq("target", target)
    .gte("created_at", new Date(Date.now() - dakika * 60000).toISOString());
  if (forLogin && error) throw new LoginDatabaseError();
  return count || 0;
}
/* [v5.0] Takma ad kuralı: herkese görünen kullanıcı adı gerçek ad olmasın */
const TAKMA_AD = /^[A-Za-z0-9çğıöşüÇĞİÖŞÜ._-]{3,20}$/;
const sadeHarf = (v: string) => String(v || "").toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" } as any)[c]).replace(/[^a-z]/g, "");
const AD_SOYAD = /^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû .'-]{3,60}$/;
/* Gerçek istemci IP'si: Cloudflare'in yazdığı başlık; yoksa x-forwarded-for'un SON değeri (ilk değerini istemci uydurabilir) */
function istemciIp(req: Request) {
  const cf = (req.headers.get("cf-connecting-ip") || "").trim();
  if (cf) return cf.slice(0, 64);
  const xff = (req.headers.get("x-forwarded-for") || "").split(",").map(x => x.trim()).filter(Boolean);
  return (xff[xff.length - 1] || req.headers.get("x-real-ip") || "").slice(0, 64) || "bilinmiyor";
}
async function denemeYaz(operation: string, target: string, payload: any = {}) {
  await supabase.from("audit_logs").insert({ actor_role: "public", operation, target, payload });
}
/* Registration quotas: account, email, shared-school network and service capacity.
   Preserve the global audit ledger and fail closed when the quota store is unavailable. */
async function registrationQuota(req: Request, username: string, email: string, googleId?: string): Promise<"ok" | "limited" | "unavailable"> {
  const ip=istemciIp(req);
  const limits=[
    {operation:"kayit",target:"genel",limit:120},
    {operation:"kayit_hesap",target:await sha256(encName(username)),limit:5},
    {operation:"kayit_eposta",target:await sha256(email.trim().toLowerCase()),limit:8},
  ];
  if(ip!=="bilinmiyor")limits.push({operation:"kayit_ag",target:await sha256(ip),limit:60});
  if(googleId)limits.push({operation:"google_kayit",target:googleId,limit:5});
  const since=new Date(Date.now()-60*60000).toISOString();
  const checks=await Promise.all(limits.map(async(l)=>{
    const result=await supabase.from("audit_logs").select("id",{count:"exact",head:true}).eq("operation",l.operation).eq("target",l.target).gte("created_at",since);
    return {error:result.error,count:result.count,limit:l.limit};
  }));
  if(checks.some(c=>c.error||c.count===null))return "unavailable";
  if(checks.some(c=>(c.count??0)>=c.limit))return "limited";
  const result=await supabase.from("audit_logs").insert(limits.map(({operation,target})=>({actor_role:"public",operation,target,payload:{}})));
  return result.error?"unavailable":"ok";
}


class LoginDatabaseError extends Error {
  constructor() {
    super("Giriş hizmetine şu anda ulaşılamıyor. Biraz sonra tekrar dene.");
  }
}

function loginData<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new LoginDatabaseError();
  return result.data;
}

async function auth(req: Request, body: any, q: URLSearchParams) {
  const token = body?.t || q.get("t") || req.headers.get("x-diji-token") || "";
  if (!token) return null;
  const th = await sha256(token);
  /* [Kota 27 Eki 2026] Oturum, öğrenci ve öğretmen satırı tek sorguda gelir (eskiden her istekte 2-3 ayrı sorgu).
     Gömülü okuma başarısız olursa eski tek tablo sorgusuna dönülür; kontroller aynen sürer. */
  const OTURUM_ALAN_BASE = "id,role,student_id,teacher_id,expires_at,last_seen_at,teacher_portal_access_id,teacher_portal_version";
  const OTURUM_ALAN = OTURUM_ALAN_BASE + ",session_scope,smartboard_pairing_id";
  let session = await supabase.from("portal_sessions")
    .select(OTURUM_ALAN + ",ogr:students!portal_sessions_student_id_fkey(id,status,role,frozen_at,profile,username,email,phone,teacher_id),ogrt:teachers!portal_sessions_teacher_id_fkey(username,full_name,email,is_admin,active,frozen_at)")
    .eq("token_hash", th).maybeSingle();
  if (session.error && ['PGRST200', 'PGRST201', '42703', 'PGRST204'].includes(session.error.code)) {
    session = await supabase.from("portal_sessions").select(OTURUM_ALAN).eq("token_hash", th).maybeSingle();
  }
  if (session.error && ['42703', 'PGRST204'].includes(session.error.code)) {
    session = await supabase.from("portal_sessions").select(OTURUM_ALAN_BASE).eq("token_hash", th).maybeSingle();
  }
  const ham = loginData(session);
  if (!ham) return null;
  const ogrGeldi = Object.prototype.hasOwnProperty.call(ham, "ogr"), ogrtGeldi = Object.prototype.hasOwnProperty.call(ham, "ogrt");
  const { ogr: onOgr, ogrt: onOgrt, ...data } = ham as any;
  if (new Date(data.expires_at).getTime() <= Date.now()) {
    await supabase.from("portal_sessions").delete().eq("id", data.id);
    return null;
  }
  if (data.session_scope === "smartboard") {
    if (!data.smartboard_pairing_id) return null;
    const pairing = await supabase.from("smartboard_pairings")
      .select("status,board_expires_at").eq("id", data.smartboard_pairing_id).maybeSingle();
    loginData(pairing);
    if (!pairing.data || pairing.data.status !== "claimed" || !pairing.data.board_expires_at || Date.parse(pairing.data.board_expires_at) <= Date.now()) {
      await supabase.from("portal_sessions").delete().eq("id", data.id);
      return null;
    }
  }
  if(data.teacher_portal_access_id){
    const grant=await supabase.from('teacher_portal_access').select('id,teacher_id,state,version,student_id,branch_status').eq('id',data.teacher_portal_access_id).maybeSingle();
    loginData(grant);
    if(grant.data?.state!=='approved'||grant.data.version!==data.teacher_portal_version||(grant.data.student_id&&grant.data.branch_status!=='english'&&!isDemoTeacherGrant(grant.data)))return null;
    const teacher=await supabase.from('teachers').select('active,frozen_at,username,is_admin').eq('id',grant.data.teacher_id).maybeSingle();
    loginData(teacher);
    if(!teacher.data?.active||teacher.data.frozen_at)return null;
    if(grant.data.student_id){
      const own=await supabase.from('students').select('email_verified_at,status,frozen_at').eq('id',grant.data.student_id).maybeSingle();
      loginData(own);
      // Approved teachers may enter their authenticated portal before verifying email.
      // Keep the linked account, grant/version, teacher identity, and smartboard checks.
      if(own.data?.status!=='approved'||own.data.frozen_at)return null;
      if(data.session_scope==='smartboard'&&!own.data.email_verified_at&&!isDemoTeacherGrant(grant.data))return null;
    }else if(teacher.data.username!=='teacher'||teacher.data.is_admin!==true)return null;
    if(data.role==='teacher'&&data.teacher_id!==grant.data.teacher_id)return null;
    if(data.role==='student'){
      const pupil=ogrGeldi?{data:onOgr,error:null}:await supabase.from('students').select('teacher_id').eq('id',data.student_id).maybeSingle();
      loginData(pupil);
      if(pupil.data?.teacher_id!==grant.data.teacher_id&&!(teacher.data.username==='teacher'&&teacher.data.is_admin===true))return null;
    }
  }
  // [YAMA 3] her istekte yazmak yerine 15 dakikada bir arka planda (non-blocking) güncelle
  if (!data.last_seen_at || Date.now() - new Date(data.last_seen_at).getTime() > 15 * 60000) {
    const touch = supabase.from("portal_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", data.id).then(() => {}, () => {});
    const rt = (globalThis as any).EdgeRuntime;
    if (rt && typeof rt.waitUntil === "function") rt.waitUntil(touch);
  }
  // A suspended or rejected learner cannot keep using an old 30-day session.
  if (data.role === "student") {
    if (!data.student_id) return null;
    const {data:student,error:studentError}=ogrGeldi?{data:onOgr,error:null}:await supabase.from("students")
      .select("id,status,role,frozen_at,profile,username,email,phone,teacher_id").eq("id",data.student_id).maybeSingle();
    if (studentError) throw new LoginDatabaseError();
    if(!student||student.frozen_at||student.status!=="approved"||student.role!=="student"||isClassroomGuest(student)&&!data.teacher_portal_access_id){
      await supabase.from("portal_sessions").delete().eq("id",data.id);
      return null;
    }
  }
  if (data.role === "teacher" && data.teacher_id) {
    const t = ogrtGeldi ? onOgrt : loginData(await supabase.from("teachers").select("username,full_name,email,is_admin,active,frozen_at").eq("id", data.teacher_id).maybeSingle());
    if (!t || t.frozen_at || t.active === false) return null;
    if(t.username!=="teacher"&&!data.teacher_portal_access_id)return null;
    return { ...data, token, yonetici: !!t.is_admin, ogretmenAdi: t.full_name || t.username, ogretmenKullanici: t.username };
  }
  const sonuc: any = { ...data, token };
  /* Aynı istekte tekrar okunmasın diye doğrulanan öğrenci satırı saklanır (yanıtlara ve kopyalara geçmez). */
  if (data.role === "student" && ogrGeldi && onOgr) Object.defineProperty(sonuc, "_ogr", { value: onOgr, enumerable: false });
  return sonuc;
}
/* [v4.0] ÇOK ÖĞRETMEN: öğretmen sadece kendi öğrencilerine erişir; yönetici herkese */
const kapsamda = (a: any, s: any) => !a || a.role !== "teacher" || !!a.yonetici || (!!s && !!a.teacher_id && s.teacher_id === a.teacher_id);
const yoneticiOlmayan = (a: any) => !!a && a.role === "teacher" && !a.yonetici;
let _yoneticiler: { t: number, ids: Set<string>, epostalar: string[] } = { t: 0, ids: new Set(), epostalar: [] };
async function yoneticiler() {
  if (Date.now() - _yoneticiler.t < 300000) return _yoneticiler;
  const { data } = await supabase.from("teachers").select("id,email").eq("is_admin", true).eq("active", true);
  _yoneticiler = { t: Date.now(), ids: new Set((data || []).map((x: any) => x.id)), epostalar: (data || []).map((x: any) => String(x.email || "").trim()).filter((e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) };
  return _yoneticiler;
}
/* Bir öğrencinin sorumlu öğretmen(ler)inin e-postası: kendi öğretmeni, yoksa yönetici(ler) */
async function sorumluEpostalar(s: any) {
  if (s && s.teacher_id) {
    const { data: t } = await supabase.from("teachers").select("email,active").eq("id", s.teacher_id).maybeSingle();
    const e = String(t?.email || "").trim();
    if (t && t.active !== false && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return [e];
  }
  const {data:owner}=await supabase.from("teachers").select("email").eq("username","teacher").eq("active",true).maybeSingle();
  if(owner?.email&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(owner.email))return [owner.email];
  return (await yoneticiler()).epostalar;
}
async function issueSession(role: "student" | "teacher", studentId?: string, teacherId?: string, portalContext: any = {}) {
  const token = crypto.randomUUID() + "-" + crypto.randomUUID();
  const th = await sha256(token);
  const { expires_at_override, ...ctx } = portalContext || {};
  const ms = role === "teacher" || ctx.teacher_portal_access_id ? OGRETMEN_OTURUM_SAAT * 3600000 : OGRENCI_OTURUM_GUN * 86400000;
  const {error} = await supabase.from("portal_sessions").insert({
    token_hash: th, role, student_id: studentId || null, teacher_id: teacherId || null, ...ctx,
    expires_at: expires_at_override || new Date(Date.now() + ms).toISOString()
  });
  if(error)throw new LoginDatabaseError();
  if(role==="student" && studentId){contacts.invalidate(studentId);await contacts.state(studentId);}
  return token;
}
async function requireStudent(a: any, requested: string) {
  if (!a) return json({ hata: "oturum", mesaj: "Oturum gerekli." }, 401);
  if (a.role === "teacher") return null;
  if (a.role !== "student" || !a.student_id) return json({ hata: "yetki", mesaj: "Öğrenci yetkisi gerekli." }, 403);
  if (requested && requested !== a.student_id) {
    const data = a._ogr?.username !== undefined ? a._ogr : (await supabase.from("students").select("id,username").eq("id", a.student_id).maybeSingle()).data;
    if (!data || encName(data.username) !== encName(requested)) return json({ hata: "yetki", mesaj: "Bu öğrenciye erişim yok." }, 403);
  }
  return null;
}
async function requireTeacher(a: any) {
  if (!a || a.role !== "teacher") return json({ hata: "yetki", mesaj: "Öğretmen yetkisi gerekli." }, 403);
  return null;
}
async function studentByName(name: string, forLogin = false) {
  const n = String(name || "").trim();
  if (!n) return null;
  const result = await supabase.from("students").select("*").ilike("username", likeKacir(n)).limit(2);
  const data = forLogin ? loginData(result) : result.data;
  return (data && data.length === 1) ? data[0] : null;
}
// [YAMA 4] İşlemin hedef öğrencisi: öğrenci oturumunda HER ZAMAN kendisi,
// öğretmen oturumunda isimle bulunan öğrenci. (Boş isimle çökme sorunu da giderildi.)
async function hedefOgrenci(a: any, name: string) {
  if (a?.role === "student" && a.student_id) {
    const { data } = await supabase.from("students").select("*").eq("id", a.student_id).maybeSingle();
    return data;
  }
  const s = await studentByName(name);
  return publicParticipant(s) && !isClassroomGuest(s) && kapsamda(a, s) ? s : null;
}
const studentByNameGenel = studentByName;
// [v3.1] Supabase tek istekte en fazla 1000 satır verir; hepsini sayfa sayfa al
async function hepsiniGetir(sorgu: () => any) {
  const out: any[] = [];
  for (let i = 0; i < 20000; i += 1000) {
    const { data, error } = await sorgu().range(i, i + 999);
    if (error || !data) break;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}
const bulunamadi = () => json({ status: "error", message: "Öğrenci bulunamadı." }, 404);

// ---------------------------------------------------------------------
// [v3] Profil: sayfanın beklediği eski biçim (rapor arşivi, grafikler,
// kitap, ders takvimi, izinler, kelime kartları, planlar, rozetler)
// ---------------------------------------------------------------------
const gunStr = (v: any) => (v ? String(v).slice(0, 10) : "");
const ortala = (l: any[], k: string) => l.length ? Math.round(l.reduce((t, x) => t + Number(x[k] || 0), 0) / l.length) : 0;
function raporSatiri(r: any) {
  const p = [r.reading_score, r.writing_score, r.vocabulary_score, r.speaking_score, r.grammar_score].map(Number).filter(Number.isFinite);
  const genel = r.genel_score != null && r.genel_score !== "" ? Number(r.genel_score) : (p.length ? Math.round(p.reduce((a, b) => a + b, 0) / p.length) : 0);
  return {
    tarih: gunStr(r.report_date), genel, okuma: Number(r.reading_score || 0), yazma: Number(r.writing_score || 0),
    vocabulary: Number(r.vocabulary_score || 0), konusma: Number(r.speaking_score || 0), grammar: Number(r.grammar_score || 0),
    deneme: Number(r.exam_score || 0), kitapAdi: r.book_name || "", sayfa: Number(r.page_no || 0), hedef: Number(r.target || 0),
    okunanSayisi: Number(r.read_count || 0), odevDonut: r.homework_feedback || "", sonrakiOdev: r.next_homework || "", sonrakiTarih: gunStr(r.next_report_date)
  };
}
async function ortakVeri() {
  const [ff, wc, bd, ap] = await Promise.all([
    supabase.from("feature_flags").select("code,target_type,target_value,enabled"),
    supabase.from("word_cards").select("class_no,unit_no,level_no,button_name,external_link").order("class_no").order("unit_no").order("level_no"),
    supabase.from("badges").select("student_name,name,required_points,emoji"),
    supabase.from("annual_plans").select("id,plan_code,title,total_weeks,plan_data")
  ]);
  return {
    flags: ff.data || [],
    kartlar: (wc.data || []).map((k: any) => ({ sinif: Number(k.class_no), unite: Number(k.unit_no), seviye: Number(k.level_no), butonAdi: k.button_name || "", disLink: k.external_link || "" })),
    rozetler: bd.data || [], planlar: ap.data || []
  };
}
async function baglamYukle(ids: string[] | null) {
  const f = (q: any) => ids ? q.in("student_id", ids) : q;
  const [rp, pp, lc, sa] = await Promise.all([
    f(supabase.from("teacher_reports").select("*")).order("report_date", { ascending: false }),
    f(supabase.from("student_plan_progress").select("student_id,plan_id,week_no,completed")),
    f(supabase.from("level_completions").select("student_id,mode,class_no,unit_no,level_no")),
    f(supabase.from("student_activities").select("student_id,status"))
  ]);
  const grup = (l: any[]) => { const m = new Map<string, any[]>(); for (const r of l || []) { if (!m.has(r.student_id)) m.set(r.student_id, []); m.get(r.student_id)!.push(r); } return m; };
  return { raporlar: grup(rp.data), plan: grup(pp.data), seviye: grup(lc.data), etkinlik: grup(sa.data) };
}
function izinlerHesapla(flags: any[], s: any) {
  const derece: any = { tumogrenciler: 0, all: 0, herkes: 0, sinif: 1, sube: 2, ogrenci: 3 }, out: any = {}, en: any = {};
  for (const f of flags) {
    const t = String(f.target_type || "tumogrenciler"), v = encName(f.target_value);
    const uyar = derece[t] === 0 || (t === "sinif" && v === String(s.class_no || "")) || (t === "sube" && v === encName(s.branch)) || (t === "ogrenci" && v === encName(s.username));
    if (!uyar) continue;
    const d = derece[t] ?? 0;
    if (en[f.code] === undefined || d >= en[f.code]) { en[f.code] = d; out[f.code] = !!f.enabled; }
  }
  return out;
}
function profileFor(s: any, o: any, b: any) {
  const p = (s.profile && typeof s.profile === "object") ? s.profile : {};
  const raporlar = (b.raporlar.get(s.id) || []).map(raporSatiri);
  const artan = raporlar.slice().reverse();
  const son = raporlar[0];
  const puan = Number(s.points || 0);
  const genelOrtalama = puan > 0 ? Math.round(puan * 10) / 10 : (p.genelOrtalama ?? ortala(raporlar, "genel"));
  const sonDenemeR = raporlar.find((r: any) => r.deneme > 0);
  const kitapR = raporlar.find((r: any) => r.kitapAdi);
  const kitapBilgi = (p.kitapBilgi && p.kitapBilgi.kitapAdi) ? p.kitapBilgi : (kitapR ? { kitapAdi: kitapR.kitapAdi, sayfa: kitapR.sayfa, hedef: kitapR.hedef || 40, okunanSayisi: kitapR.okunanSayisi || 1 } : {});
  const dersler = (Array.isArray(p.dersler) && p.dersler.length) ? p.dersler : (son ? [{ tarih: son.tarih, durum: "yapildi" }, { tarih: son.sonrakiTarih, durum: "sonraki" }] : []);
  const kodlar = String(p.AtananPlan || p.atananPlan || "").split(/[,;]/).map(x => x.trim()).filter(Boolean);
  const ilerleme = b.plan.get(s.id) || [], atananPlanlar: any[] = [];
  for (const kod of kodlar) {
    const plan = o.planlar.find((x: any) => encName(x.plan_code) === encName(kod)); if (!plan) continue;
    for (const h of (Array.isArray(plan.plan_data) ? plan.plan_data : [])) {
      const w = Number(h.hafta);
      atananPlanlar.push({ planKodu: plan.plan_code, hafta: w, aciklama: h.aciklama || "", tamamlandiMi: ilerleme.some((x: any) => x.plan_id === plan.id && Number(x.week_no) === w && x.completed) });
    }
  }
  const tamamHafta = atananPlanlar.filter(x => x.tamamlandiMi).length;
  const etk = b.etkinlik.get(s.id) || [];
  const rozetler = o.rozetler
    .filter((r: any) => {
      const rozetSahibi = encName(r.student_name);
      const ogrenciAdi = encName(s.username);

      // Genel rozetler: HERKES
      const herkesRozeti = rozetSahibi === "herkes";

      // Öğrenciye özel rozet
      const ozelRozet = rozetSahibi === ogrenciAdi;

      // Eski sistemdeki boş student_name kayıtlarını da destekle
      const genelBosRozet = !rozetSahibi;

      return herkesRozeti || ozelRozet || genelBosRozet;
    })
    .map((r: any) => ({
      rozetAdi: r.name,
      gerekliPuan: Number(r.required_points || 0),
      emoji: r.emoji || "🏅"
    }));
  return {
    ogrenci: s.username, Sinif: s.class_no || "", sinif: s.class_no || "", sube: s.branch || "", Sube: s.branch || "",
    ogretmenBagli: !!s.teacher_id,
    adSoyad: s.full_name || "", okul: s.school || "",
    telefon: s.phone || "", email: s.email || "", emailDogrulandi:!!s.email_verified_at, durum: s.status === "pending" ? "onay bekliyor" : s.status, toplamsure: s.total_seconds || 0,
    enerji: s.energy, enerjiMax: s.energy_max, streak: s.streak, puan: s.points, altin: s.gold, xp: s.xp,
    genelPuan: son ? son.genel : genelOrtalama, genelOrtalama,
    etkinlikBasarisi: etk.length ? Math.round(etk.filter((x: any) => x.status === "completed").length / etk.length * 100) : (p.etkinlikBasarisi ?? 0),
    sonDeneme: sonDenemeR ? sonDenemeR.deneme : (p.sonDeneme ?? 0),
    okumaOrt: ortala(raporlar, "okuma"), yazmaOrt: ortala(raporlar, "yazma"), vocabOrt: ortala(raporlar, "vocabulary"), konusmaOrt: ortala(raporlar, "konusma"), grammarOrt: ortala(raporlar, "grammar"),
    dersler, arsivListesi: raporlar, kitapBilgi,
    gelisimSerisi: artan.map((r: any) => ({ tarih: r.tarih, genel: r.genel })),
    denemeSerisi: artan.filter((r: any) => r.deneme > 0).map((r: any) => ({ tarih: r.tarih, deneme: r.deneme })),
    rozetListesi: rozetler.length ? rozetler : (p.rozetListesi || []),
    izinler: izinlerHesapla(o.flags, s), kelimeHavuzu: undefined,
    seviyeIlerleme: (b.seviye.get(s.id) || []).filter((x: any) => x.mode === "external").map((x: any) => ({ sinif: Number(x.class_no), unite: Number(x.unit_no), seviye: Number(x.level_no), tamamlandi: true })),
    secilenSinif: Number(s.selected_class || 0) || "",
    aktiviteKartlari: o.kartlar, atananPlanlar,
    planToplamHafta: atananPlanlar.length, planTamamlananHafta: tamamHafta,
    planIlerlemeYuzdesi: atananPlanlar.length ? Math.round(tamamHafta / atananPlanlar.length * 100) : 0
  };
}

async function audit(a: any, operation: string, target: string, payload: any = {}) {
  await supabase.from("audit_logs").insert({
    actor_role: a?.role || "public", actor_id: a?.student_id || a?.teacher_id || null, operation, target, payload
  });
}

// ---------------------------------------------------------------------
// Liderlik
// [YAMA 5] Öğrencinin skor kaydı her seferinde 403 "Oyuncu uyuşmuyor" dönüyordu
// ---------------------------------------------------------------------
const leaderboardKey: Record<string, string> = {
  canavarLiderlikKaydet: "canavar", kuleLiderlikKaydet: "kule", fenerLiderlikKaydet: "fener",
  kelimeLiderlikKaydet: "kelime", hafizaLiderlikKaydet: "hafiza", yagmurLiderlikKaydet: "yagmur",
  asmacaLiderlikKaydet: "asmaca", kelimebulLiderlikKaydet: "kelimebul", jeopardyLiderlikKaydet: "jeopardy",
  boslukLiderlikKaydet: "bosluk", konusmaLiderlikKaydet: "konusma", eslestirmeLiderlikKaydet: "eslestirme", trenLiderlikKaydet: "tren", harfBahcesiLiderlikKaydet: "harfbahcesi", dikteLiderlikKaydet: "dikte", cumleLiderlikKaydet: "cumle"
};
const leaderboardGetKey: Record<string, string> = {
  canavarLiderlikTumunuGetir: "canavar", kuleLiderlikTumunuGetir: "kule", fenerLiderlikTumunuGetir: "fener",
  kelimeLiderlikTumunuGetir: "kelime", hafizaLiderlikTumunuGetir: "hafiza", yagmurLiderlikTumunuGetir: "yagmur",
  asmacaLiderlikTumunuGetir: "asmaca", kelimebulLiderlikTumunuGetir: "kelimebul", jeopardyLiderlikTumunuGetir: "jeopardy",
  boslukLiderlikTumunuGetir: "bosluk", konusmaLiderlikTumunuGetir: "konusma", eslestirmeLiderlikTumunuGetir: "eslestirme", trenLiderlikTumunuGetir: "tren", harfBahcesiLiderlikTumunuGetir: "harfbahcesi", dikteLiderlikTumunuGetir: "dikte", cumleLiderlikTumunuGetir: "cumle"
};
const legacyClassNo = (v: any) => { const m = String(v ?? "").match(/(\d+)/); return m ? Number(m[1]) : null; };
const scoreRow = (r: any) => ({
  isim: r.student_name, ogrenci: r.student_name, sinif: r.extra?.legacy_class || (r.class_no ? String(r.class_no) + ". Sınıf" : ""),
  unite: r.unit_name || "", dogru: r.correct_count || 0, yanlis: r.wrong_count || 0,
  sure: String(r.detail || "").match(/\d+\s*s/)?.[0] || (r.duration_seconds || 0) + "s",
  suresaniye: r.duration_seconds || 0, puan: Number(r.score || 0), tarih: r.played_on
});

function scoreV3(body:any, seconds:any) {
  const correct=Number(body.dogru),wrong=Number(body.yanlis),base=Number(body.puanTemel),time=Number(seconds);
  if (!Number.isInteger(correct)||correct<0||correct>32||!Number.isInteger(wrong)||wrong<0||wrong>10000||!Number.isFinite(base)||base<0||base>correct*200+200||!Number.isFinite(time)||time<0||(correct>0&&time<=0)) return null;
  return (globalThis as any).DijiScoreRules.calculate({base,correct,wrong,seconds:time});
}

async function leaderboardSave(op: string, body: any, a: any) {
  const key = leaderboardKey[op];
  const name = String(body.isim || body.ogrenci || "");
  const s = await hedefOgrenci(a, name);
  if (key === "harfbahcesi" || body.runId) {
    if (!s?.id) return bulunamadi();
    if (!(key === "harfbahcesi" ? /^[0-9a-f-]{36}$/i : /^[a-zA-Z0-9_-]{8,100}$/).test(String(body.runId || ""))) return json({status:"error",message:"Geçersiz oyun kaydı."},400);
    const prior = await supabase.from("game_scores").select("id").eq("student_id",s.id).eq("game_key",key).contains("extra",{run_id:body.runId}).limit(1);
    if (prior.error) return json({status:"error",message:"Kayıt doğrulanamadı."},500);
    if (prior.data?.length) return json({status:"success"});
  }
  /* [v5.0] Sadece gerçek bir öğrenci adına skor yazılır (öğretmen hesabı istediği adla tabloya satır ekleyemesin) */
  if (!s?.id) return bulunamadi();
  if(a?.role==='student'){
    const codes:any={kelime:'ky',jeopardy:'jp',konusma:'kp'};
    const run=await supabase.from('dm_verified_runs').select('game,class_no,units,stop_no').eq('student_id',s.id).eq('run_id',String(body.runId||'')).maybeSingle();
    if(run.error||!run.data||run.data.game!==(codes[key]||key)){if(key==="fener"||await verifiedGames.required())return json({ok:false,message:'Doğrulanmış oyun oturumu gerekli.'},409);}
    else{
    const verified=await supabase.rpc('dm_verified_result',{actor:s.id,run_key:String(body.runId),game_code:run.data.game,cls:run.data.class_no,unit_ids:run.data.units,stop_id:run.data.stop_no});
    if(verified.error)return json({ok:false,message:'Oyun sonucu doğrulanamadı.'},409);
    body={...body,dogru:verified.data.correct,yanlis:verified.data.wrong,suresaniye:verified.data.seconds,puanTemel:verified.data.correct*100,puanSurum:3,sinif:String(run.data.class_no),unite:run.data.units.join(',')};
    }
  }
  const v3 = Number(body.puanSurum)===3;
  const scored=v3?scoreV3(body,body.suresaniye):null;
  if(v3&&!scored)return json({status:"error",message:"Geçersiz süre veya puan verisi."},400);
  const v2 = Number(body.puanSurum) === 2 && ADIL_OYUNLAR.has(key);
  const puan = scored ? scored.puan : Math.max(0, Math.min(v2 ? 1000 : 100000, num(body.puan)));
  const row = {
    game_key: key, student_id: s?.id || null, student_name: s?.username || temizMetin(name, 60),
    class_no: legacyClassNo(body.sinif) ?? s?.class_no ?? null, unit_no: legacyClassNo(body.unite),
    unit_name: temizMetin(body.unite, 80) || null, score: puan, correct_count: Math.max(0, num(body.dogru)),
    wrong_count: Math.max(0, num(body.yanlis)), duration_seconds: Math.max(0, Math.round(num(body.suresaniye))),
    detail: temizMetin(body.detay || body.sure, 200) || null, played_on: body.tarih || new Date().toISOString().slice(0, 10),
    extra: { legacy_class: body.sinif || null, v: v3 ? 3 : v2 ? 2 : 1, ...(scored ? {base:scored.temelPuan,speed:scored.hizBonusu,penalty:scored.hataCezasi}:{}), ...(body.runId ? {run_id:body.runId,reward_protocol:1} : {}) }
  };
  const ins = await supabase.from("game_scores").insert(row);
  if (ins.error) { console.error("leaderboardSave", ins.error); return json({ status: "error", message: "Skor kaydedilemedi." }, 500); }
  if (row.student_id&&!a?.teacher_portal_access_id) await supabase.from("feed_events").insert({
    student_id: row.student_id, event_type: "game_score",
    payload: { game_name: key, game_key: key, score: row.score, unit_name: row.unit_name, icon: key === "konusma" ? "🗣️" : key === "eslestirme" ? "🧩" : key === "tren" ? "🚂" : "🎮", student_name: row.student_name }
  });
  return json({ status: "success" });
}
// [v3.5] Adil puanlama: 9 oyun 1000'lik ölçekte. Sıralama: puan ↓, süre ↑, tarih ↑.
// Her öğrencinin sadece en iyi skoru listelenir. donem=hafta → bu pazartesiden beri.
const ADIL_OYUNLAR = new Set(["canavar", "kule", "fener", "kelime", "jeopardy", "bosluk", "hafiza", "yagmur", "asmaca", "kelimebul", "eslestirme", "tren", "harfbahcesi", "konusma", "dikte", "cumle"]);
function haftaBasi() {
  const tr = new Date(Date.now() + 3 * 3600000);               // İstanbul saati
  const gun = (tr.getUTCDay() + 6) % 7;                         // pazartesi = 0
  tr.setUTCDate(tr.getUTCDate() - gun);
  return tr.toISOString().slice(0, 10);
}
async function leaderboardGet(op: string, body: any, q: URLSearchParams) {
  const key = leaderboardGetKey[op];
  const cls = String(val(body, q, "sinif") || "");
  const donem = String(val(body, q, "donem") || "tum");
  const adil = ADIL_OYUNLAR.has(key);
  let query = supabase.from("game_scores").select("*").eq("game_key", key)
    .order("score", { ascending: false }).order("duration_seconds", { ascending: true }).order("played_on", { ascending: true }).limit(adil ? 1000 : 100);
  if (adil) query = query.contains("extra", { v: Number(val(body,q,"puanSurum"))===3 ? 3 : 2 });
  if (adil && donem === "hafta") query = query.gte("played_on", haftaBasi());
  const cn = legacyClassNo(cls);
  if (cn !== null && !/^Büyü/i.test(cls)) query = query.eq("class_no", cn);
  const { data } = await query;
  let rows = (data || []).filter(publicParticipant);
  const visibleScores=new Set((await socialSafety.filterStudents(rows.map((r:any)=>({id:r.student_id})),null)).map((r:any)=>r.id));
  rows=rows.filter((r:any)=>r.student_id == null || visibleScores.has(r.student_id));
  if (/^Büyü/i.test(cls)) rows = rows.filter((r: any) => String(r.extra?.legacy_class || r.unit_name || "").toLowerCase() === cls.toLowerCase());
  if (adil) {
    const gorulen = new Set<string>();
    rows = rows.filter((r: any) => { const k = r.student_id || encName(r.student_name); if (gorulen.has(k)) return false; gorulen.add(k); return true; }).slice(0, 100);
  }
  return json(rows.map(scoreRow));
}

async function rootData(a: any,delta=false,version="") {
  const send=async(rows:any[])=>json(delta?await transferDelta("profile",transferScope(a),version,rows):rows);
  if (!a) return json([]);
  const o = await ortakVeri();
  if (a.role === "teacher") {
    let sorgu = memberStudents(supabase.from("students").select("*").neq("id",DEMO_ID)).order("username");
    if (!a.yonetici) sorgu = sorgu.eq("teacher_id", a.teacher_id);
    const { data } = await sorgu;
    const b = await baglamYukle(null);
    return send((data || []).map(s => profileFor(s, o, b)));
  }
  const { data } = await supabase.from("students").select("*").eq("id", a.student_id).maybeSingle();
  if (!data) return json([]);
  const b = await baglamYukle([a.student_id]);
  return send([profileFor(data, o, b)]);
}

const PUBLIC_BADGES: any[] = [];

// =====================================================================
// [v3.2] OTOMASYON: ödev cezası, ödev hatırlatma e-postası, veli raporu
// =====================================================================
const ODEV_CEZA_GUN = Number(Deno.env.get("ODEV_CEZA_GUN") || 5);      // kaç günde bir
const ODEV_CEZA_PUAN = Number(Deno.env.get("ODEV_CEZA_PUAN") || 1);    // kaç puan düşülür
/* [v4.6] Tatillerde ödev cezası işlemez. Secret: ODEV_TATILLER
   Biçim: başlangıç:bitiş;başlangıç:bitiş   örnek: 2026-06-27:2026-09-06;2027-01-16:2027-01-31 */
const ODEV_TATILLER: [number, number][] = String(Deno.env.get("ODEV_TATILLER") || "")
  .split(/[;\n]/).map(x => x.trim().split(":")).filter(p => p.length === 2)
  .map(([a, b]) => [Date.parse(a.trim() + "T00:00:00+03:00"), Date.parse(b.trim() + "T23:59:59+03:00")] as [number, number])
  .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a);
function etkinSureMs(bas: number, son: number) {
  let ms = Math.max(0, son - bas);
  for (const [a, b] of ODEV_TATILLER) ms -= Math.max(0, Math.min(son, b) - Math.max(bas, a));
  return Math.max(0, ms);
}
const PORTAL_URL = "https://app.dijimedu.com/ingilizce/";
const hk = (v: any) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const epostaGecerli = (e: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || "").trim());
const trTarih = (v: any) => { const d = new Date(String(v || "")); return isNaN(d.getTime()) ? String(v || "") : d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }); };
function mailKabugu(baslik: string, icerik: string) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e9e2ff;border-radius:16px;overflow:hidden;color:#2d2350">
<div style="background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;padding:18px 20px;font-size:18px;font-weight:bold">🦜 Diji-Medu İngilizce · ${hk(baslik)}</div>
<div style="padding:20px;font-size:14px;line-height:1.6">${icerik}</div>
<div style="background:#faf7ff;padding:12px 20px;font-size:12px;color:#8a78b8">Bu e-posta Diji-Medu İngilizce Portalı tarafından öğretmen adına gönderilmiştir. Portal: <a href="${PORTAL_URL}" style="color:#7c3aed">${PORTAL_URL}</a></div></div>`;
}
function metniHtmlYap(metin: string) {
  return hk(metin).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/_([^_\n]+)_/g, "<i>$1</i>").replace(/\n/g, "<br>");
}
function rubrikMailHtml(ad: string, x: any) {
  const satir = (k: string, v: any) => `<tr><td style="padding:6px 10px;border-bottom:1px solid #f1ecff">${k}</td><td style="padding:6px 10px;border-bottom:1px solid #f1ecff;font-weight:bold;text-align:right">${hk(v)}</td></tr>`;
  let h = `<p>Sayın Veli,</p><p><b>${hk(ad)}</b> için <b>${trTarih(x.report_date)}</b> tarihli ders değerlendirmesi aşağıdadır.</p>
<table style="width:100%;border-collapse:collapse;background:#fbf9ff;border-radius:10px">
${satir("📖 Okuma", x.reading_score)}${satir("✍️ Yazma", x.writing_score)}${satir("🔤 Kelime", x.vocabulary_score)}${satir("🗣️ Konuşma", x.speaking_score)}${satir("🧩 Dil bilgisi", x.grammar_score)}
${x.genel_score != null ? satir("⭐ Genel", x.genel_score) : ""}${x.exam_score ? satir("📝 Deneme", x.exam_score) : ""}</table>`;
  if (x.book_name) h += `<p>📚 <b>Okunan kitap:</b> ${hk(x.book_name)}${x.page_no ? ` · ${hk(x.page_no)}. sayfa` : ""}</p>`;
  if (x.homework_feedback) h += `<p>💬 <b>Ödev geri dönütü:</b><br>${metniHtmlYap(x.homework_feedback)}</p>`;
  if (x.next_homework) h += `<p>🎯 <b>Sonraki ödev:</b><br>${metniHtmlYap(x.next_homework)}</p>`;
  if (x.next_report_date) h += `<p>📅 <b>Sonraki ders:</b> ${trTarih(x.next_report_date)}</p>`;
  return mailKabugu("Gelişim Raporu", h);
}
/* [v4.1] E-postalar doğrudan Supabase'den gönderilir (Google Apps Script gerekmez).
   Supabase → Edge Functions → Secrets:
     BREVO_API_KEY   (ya da RESEND_API_KEY)
     EPOSTA_GONDEREN = e-posta servisinde doğrulanmış gönderen adresi
     EPOSTA_GONDEREN_AD = görünen ad (isteğe bağlı) */
async function epostaGonder(m: any): Promise<{ ok: boolean, hata?: string }> {
  const brevo = String(Deno.env.get("BREVO_API_KEY") || "").trim(), resend = String(Deno.env.get("RESEND_API_KEY") || "").trim();
  const kimden = String(Deno.env.get("EPOSTA_GONDEREN") || "").trim(), ad = String(Deno.env.get("EPOSTA_GONDEREN_AD") || "Diji-Medu İngilizce").trim();
  if (!kimden) return { ok: false, hata: "EPOSTA_GONDEREN tanımlı değil" };
  try {
    let r: Response;
    if (brevo) r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": brevo, "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ sender: { email: kimden, name: ad }, to: [{ email: m.to_email }], subject: m.subject, htmlContent: m.html || hk(m.text_body || ""), ...(m.text_body ? { textContent: m.text_body } : {}) }) });
    else if (resend) r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "Authorization": `Bearer ${resend}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `${ad} <${kimden}>`, to: [m.to_email], subject: m.subject, html: m.html || hk(m.text_body || ""), ...(m.text_body ? { text: m.text_body } : {}) }) });
    else return { ok: false, hata: "BREVO_API_KEY ya da RESEND_API_KEY tanımlı değil" };
    if (r.ok) return { ok: true };
    return { ok: false, hata: `${r.status} ${(await r.text()).slice(0, 250)}` };
  } catch (e) { return { ok: false, hata: String(e).slice(0, 250) }; }
}
async function kuyrukSatiriGonder(id: number, m: any) {
  const {data:slot,error:slotError}=await supabase.rpc("dm_mail_slot_for_message",{mail_id:id});
  if(slotError||!slot){
    const retry=new Date();retry.setUTCHours(24,1,0,0);
    await supabase.from("mail_queue").update({send_after:retry.toISOString(),error:"Günlük e-posta kotası: gönderim ertelendi."}).eq("id",id);
    return {ok:false,hata:"Günlük e-posta kotası: gönderim ertelendi."};
  }
  const g = await epostaGonder(m);
  if (g.ok) {
    if(m.kind==="dogrulama"&&m.student_id) await supabase.from("dm_email_verifications").update({expires_at:new Date(Date.now()+86400000).toISOString()}).eq("student_id",m.student_id).eq("email",m.to_email).is("consumed_at",null);
    await supabase.from("mail_queue").update({ sent_at: new Date().toISOString(), error: null }).eq("id", id);
  }
  else if (/429|not_enough_credits|quota|daily.*limit/i.test(g.hata||"")) await supabase.from("mail_queue").update({send_after:new Date(Date.now()+3600000).toISOString(),error:"E-posta sağlayıcı kotası: gönderim ertelendi."}).eq("id",id);
  else { const { data: x } = await supabase.from("mail_queue").select("attempts").eq("id", id).maybeSingle(); await supabase.from("mail_queue").update({ attempts: num(x?.attempts) + 1, error: String(g.hata || "").slice(0, 300) }).eq("id", id); }
  return g;
}
/* Bekleyen e-postaları gönder (zamanlayıcı 5 dakikada bir çağırır) */
async function kuyruguIsle(limit = 40) {
  const { data } = await supabase.from("mail_queue").select("id,student_id,kind,to_email,subject,html,text_body").is("sent_at", null).neq("kind", "yeni_ogrenci_yonetici").lt("attempts", 5).lte("send_after", new Date().toISOString()).order("priority",{ascending:false}).order("id").limit(limit);
  let gonderilen = 0, hata = 0, sonHata = "";
  for (const m of data || []) { const g = await kuyrukSatiriGonder(m.id, m); if (g.ok) gonderilen++; else { hata++; sonHata = g.hata || ""; } }
  return { ok: true, bekleyen: (data || []).length, gonderilen, hata, sonHata };
}
async function kuyrugaEkle(m: any) {
  const critical = ["dogrulama","veli_guvenlik","onay","ogretmen_kayit","ogretmen_kayit_yonetici"].includes(m.kind) || (m.kind==="kayit" && /^Şifre (yenileme|değiştirildi) – /.test(String(m.subject||"")));
  if (critical) m={...m,priority:Math.max(200,Number(m.priority)||0)};
  const { data, error } = await supabase.from("mail_queue").insert(m).select("id").single();
  if (error) { console.error("mail_queue", error.message); return false; }
  /* Hemen gönderilecekse beklemeden gönder (arka planda); gecikmeli olanları zamanlayıcı gönderir */
  if (!m.send_after || Date.parse(m.send_after) <= Date.now() + 5000) {
    const is = kuyrukSatiriGonder(data.id, m).catch(e => console.error("e-posta", e));
    const er = (globalThis as any).EdgeRuntime;
    if (er && typeof er.waitUntil === "function") er.waitUntil(is); else await is;
  }
  return true;
}

async function yeniOgretmenYoneticiBildirimi(s: {id:string,username:string}) {
  try {
    const admins=new Set((await yoneticiler()).epostalar.map(address=>address.toLowerCase()));
    const subject="Diji-Medu · Yeni öğretmen kaydı";
    const html=mailKabugu("Yeni öğretmen kaydı",`<p><b>${hk(s.username)}</b> kullanıcı adıyla yeni bir İngilizce öğretmeni kaydoldu.</p><p>Başvuruyu Öğretmen Paneli’ndeki onay bekleyen hesaplardan inceleyebilirsin.</p>`);
    for (const address of admins) {
      const queued=await kuyrugaEkle({student_id:s.id,to_email:address,kind:"ogretmen_kayit_yonetici",subject,html});
      if(!queued)console.error("teacher signup notification could not be queued");
    }
  } catch(e) {
    console.error("teacher signup notification failed",String(e).slice(0,160));
  }
}
async function odevOtomasyonu(deneme: boolean) {
  const simdi = Date.now(), gunMs = 86400000, periyot = ODEV_CEZA_GUN * gunMs;
  const ozet: any = { deneme, cezaGun: ODEV_CEZA_GUN, cezaPuan: ODEV_CEZA_PUAN, tatilSayisi: ODEV_TATILLER.length, bekleyenOdev: 0, yeniCeza: 0, cezaAlanOgrenci: 0, hatirlatmaMaili: 0, epostasiOlmayan: 0, detay: [] as any[] };
  const [ogr, sa, sv, eskiCeza] = await Promise.all([
    hepsiniGetir(() => memberStudents(supabase.from("students").select("id,username,email,points,class_no,branch,teacher_id,created_at")).eq("status", "approved").order("username")),
    hepsiniGetir(() => supabase.from("student_activities").select("id,student_id,status,assigned_at,activities(display_name,active)").neq("status", "completed").order("id")),
    hepsiniGetir(() => supabase.from("student_videos").select("id,student_id,watched_at,assigned_at,videos(title,active)").is("watched_at", null).order("id")),
    hepsiniGetir(() => supabase.from("points_transactions").select("auto_key").like("auto_key", "odev:%").order("auto_key"))
  ]);
  const verildi = new Set(eskiCeza.map((x: any) => x.auto_key));
  const ogrMap = new Map(ogr.map((s: any) => [s.id, s]));
  const kisi = new Map<string, { bekleyen: any[], yeni: any[] }>();
  const isle = (tur: string, id: any, sid: string, ad: string, aktif: boolean, atanma: any) => {
    if (!ogrMap.has(sid) || aktif === false || !atanma) return;
    /* [v4.6] Süre, ödevin verildiği gün ile öğrencinin kayıt olduğu günden hangisi daha yeniyse ondan başlar; tatil günleri sayılmaz */
    const st: any = ogrMap.get(sid);
    const bas = Math.max(Date.parse(atanma) || 0, Date.parse(st?.created_at || "") || 0);
    const sure = etkinSureMs(bas, simdi);
    const gun = Math.floor(sure / gunMs), donem = Math.floor(sure / periyot);
    if (!kisi.has(sid)) kisi.set(sid, { bekleyen: [], yeni: [] });
    const k = kisi.get(sid)!;
    k.bekleyen.push({ tur, ad, gun });
    ozet.bekleyenOdev++;
    for (let n = 1; n <= donem; n++) {
      const key = `odev:${tur === "Video" ? "v" : tur === "Ödev" ? "a" : "e"}:${id}:${n}`;
      if (!verildi.has(key)) k.yeni.push({ key, ad, tur, gun: n * ODEV_CEZA_GUN });
    }
  };
  for (const x of sa) isle("Etkinlik", x.id, x.student_id, x.activities?.display_name || "Etkinlik", x.activities?.active, x.assigned_at);
  for (const x of sv) isle("Video", x.id, x.student_id, x.videos?.title || "Video", x.videos?.active, x.assigned_at);
  /* Öğretmen panelinden verilen ödevler (Ders Çalış konuları, mini oyunlar) */
  const { data: asg } = await supabase.from("assignments").select("id,title,class_no,branch,created_at,teacher_id").eq("active", true);
  const Yot = await yoneticiler();
  if (asg && asg.length) {
    const { data: ast } = await supabase.from("assignment_status").select("assignment_id,student_id").in("assignment_id", asg.map((x: any) => x.id));
    const yap = new Set((ast || []).map((x: any) => x.assignment_id + "|" + x.student_id));
    for (const o of asg) for (const st of ogr) {
      if (Number(st.class_no) !== Number(o.class_no)) continue;
      if (o.branch && encName(st.branch) !== encName(o.branch)) continue;
      if (o.teacher_id && !Yot.ids.has(o.teacher_id) && st.teacher_id !== o.teacher_id) continue;
      if (yap.has(o.id + "|" + st.id)) continue;
      isle("Ödev", `${o.id}-${st.id}`, st.id, String(o.title).replace(/^[^\s]+\s/, ""), true, o.created_at);
    }
  }

  for (const [sid, k] of kisi) {
    if (!k.yeni.length) continue;
    const s: any = ogrMap.get(sid);
    ozet.yeniCeza += k.yeni.length; ozet.cezaAlanOgrenci++;
    if (ozet.detay.length < 40) ozet.detay.push({ ogrenci: s.username, yeniCeza: k.yeni.length, bekleyen: k.bekleyen.map(b => `${b.ad} (${b.gun} gün)`) });
    if (!epostaGecerli(s.email)) ozet.epostasiOlmayan++; else ozet.hatirlatmaMaili++;
    if (deneme) continue;
    let bakiye = Number(s.points || 0), dusulen = 0;
    for (const c of k.yeni) {
      const sonra = Math.round(Math.max(0, bakiye - ODEV_CEZA_PUAN) * 10) / 10;
      const { error } = await supabase.from("points_transactions").insert({ student_id: sid, change_amount: Math.round((sonra - bakiye) * 10) / 10, balance_after: sonra, reason: `${c.ad} ödevi ${c.gun} gündür yapılmadı`, auto_key: c.key });
      if (error) { if (!/duplicate|unique/i.test(error.message)) console.error("ceza", error.message); continue; }
      dusulen += bakiye - sonra; bakiye = sonra;
    }
    await supabase.from("students").update({ points: bakiye }).eq("id", sid);
    const liste = k.yeni.map(c => c.ad).filter((v, i, a) => a.indexOf(v) === i).join(", ");
    await supabase.from("notifications").insert({ recipient_student_id: sid, type: "odev", message: `📌 Yapılmayan ödev: ${liste}. ${ODEV_CEZA_GUN} günde bir ${ODEV_CEZA_PUAN} puan düşülür, hemen tamamla!` });
    if (epostaGecerli(s.email)) {
      const satirlar = k.bekleyen.sort((a, b) => b.gun - a.gun).map(b => `<li><b>${hk(b.ad)}</b> <span style="color:#8a78b8">(${b.tur})</span> · <b style="color:${b.gun >= ODEV_CEZA_GUN ? "#dc2626" : "#2d2350"}">${b.gun} gündür bekliyor</b></li>`).join("");
      await kuyrugaEkle({ student_id: sid, to_email: String(s.email).trim(), kind: "hatirlatma", subject: `Ödev hatırlatması – ${s.username}`,
        html: mailKabugu("Ödev Hatırlatması", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> için portalda tamamlanmamış ödevler var:</p><ul style="padding-left:18px">${satirlar}</ul>
<p>Her ödev, verildiği günden itibaren <b>${ODEV_CEZA_GUN} günde bir</b> yapılmadığında genel puandan <b>${ODEV_CEZA_PUAN} puan</b> düşülmektedir. Tatil günleri hesaba katılmaz. Ödev tamamlanınca puan düşümü durur.</p>
<p style="text-align:center;margin:22px 0"><a href="${PORTAL_URL}" style="background:#7c3aed;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:bold">Portala git ve ödevi tamamla</a></p>`) });
    }
  }
  return ozet;
}

// =====================================================================
// [v3.3] OTOMATİK TEMİZLİK: eski ve gereksiz kayıtları siler
// Süreleri değiştirmek için sadece "gun" değerlerini düzenleyin.
// Öğrenci verisi (puanlar, rubrikler, ilerleme, rozetler, mesajlar,
// ödevler, okuma sonuçları, puan geçmişi) ASLA silinmez.
// =====================================================================
const TEMIZLIK_KURALLARI: { ad: string, tablo: string, gun: number, filtre: (q: any, sinir: string) => any }[] = [
  { ad: "Süresi dolmuş oturumlar", tablo: "portal_sessions", gun: 0, filtre: (q) => q.lt("expires_at", new Date().toISOString()) },
  { ad: "Gönderilmiş e-postalar", tablo: "mail_queue", gun: 30, filtre: (q, t) => q.not("sent_at", "is", null).lt("sent_at", t) },
  { ad: "Gönderilemeyen eski e-postalar", tablo: "mail_queue", gun: 30, filtre: (q, t) => q.is("sent_at", null).gte("attempts", 5).lt("created_at", t) },
  { ad: "İşlem günlüğü (audit)", tablo: "audit_logs", gun: 90, filtre: (q, t) => q.lt("created_at", t) },
  { ad: "Okunmuş bildirimler", tablo: "notifications", gun: 60, filtre: (q, t) => q.not("read_at", "is", null).lt("created_at", t) },
  { ad: "Okunmamış çok eski bildirimler", tablo: "notifications", gun: 180, filtre: (q, t) => q.lt("created_at", t) },
  { ad: "Akış olayları (takipler hariç)", tablo: "feed_events", gun: 60, filtre: (q, t) => q.neq("event_type", "takip").lt("created_at", t) },
  { ad: "Enerji hareketleri", tablo: "energy_transactions", gun: 60, filtre: (q, t) => q.lt("created_at", t) },
  { ad: "Eski düellolar", tablo: "duels", gun: 60, filtre: (q, t) => q.lt("created_at", t) },
  { ad: "Ders içi puan geri alma kayıtları", tablo: "class_point_actions", gun: 30, filtre: (q, t) => q.lt("action_at", t) },
  { ad: "Bir yıldan eski oyun skorları", tablo: "game_scores", gun: 365, filtre: (q, t) => q.lt("played_on", t.slice(0, 10)) },
  /* [v4.3] eklenenler */
  { ad: "Bir yıldan eski sohbet mesajları", tablo: "chat_messages", gun: 365, filtre: (q, t) => q.lt("created_at", t) },
  { ad: "Kaldırılmış eski ödevler", tablo: "assignments", gun: 90, filtre: (q, t) => q.eq("active", false).lt("created_at", t) },
  { ad: "Gönderilmiş e-postaların içeriği (başlık ve alıcı kalır)", tablo: "mail_queue", gun: 3, filtre: (q, t) => q.not("sent_at", "is", null).not("html", "is", null).lt("sent_at", t) },
  /* [v4.7] */
  { ad: "Eski şifre yenileme bağlantıları", tablo: "dm_password_resets", gun: 7, filtre: (q, t) => q.lt("created_at", t) }
];

async function temizlikCalistir(deneme: boolean) {
  const sonuc: any[] = []; let toplam = 0;
  for (const k of TEMIZLIK_KURALLARI) {
    const sinir = new Date(Date.now() - k.gun * 86400000).toISOString();
    try {
      const icerik = k.ad.startsWith("Gönderilmiş e-postaların içeriği");
      const { count, error } = deneme
        ? await k.filtre(supabase.from(k.tablo).select("*", { count: "exact", head: true }), sinir)
        : icerik ? await k.filtre(supabase.from(k.tablo).update({ html: null, text_body: null }, { count: "exact" }), sinir)
        : await k.filtre(supabase.from(k.tablo).delete({ count: "exact" }), sinir);
      if (error) { sonuc.push({ kural: k.ad, tablo: k.tablo, saklama: k.gun + " gün", hata: error.message }); continue; }
      toplam += count || 0;
      sonuc.push({ kural: k.ad, tablo: k.tablo, saklama: k.gun ? k.gun + " gün" : "süresi dolunca", [deneme ? "silinecek" : "silinen"]: count || 0 });
    } catch (e) { sonuc.push({ kural: k.ad, tablo: k.tablo, hata: String(e) }); }
  }
  if (!deneme) await supabase.from("audit_logs").insert({ actor_role: "sistem", operation: "temizlik", target: "", payload: { toplam } });
  return { ok: true, deneme, [deneme ? "toplamSilinecek" : "toplamSilinen"]: toplam, kurallar: sonuc };
}

async function otomasyonIslem(req: Request, body: any) {
  const beklenen = String(Deno.env.get("OTOMASYON_TOKEN") || "").trim(), gelen = String(req.headers.get("x-diji-otomasyon") || "").trim();
  if (beklenen.length < 20) return json({ ok: false, mesaj: "Sunucuda OTOMASYON_TOKEN yok ya da 20 karakterden kısa." }, 403);
  if (gelen !== beklenen) return json({ ok: false, mesaj: "Otomasyon anahtarı eşleşmiyor." }, 403);   /* [v4.6] anahtar hakkında ipucu verilmez */
  const is = String(body.is || "");
  if (is === "odevKontrol") return json({ ok: true, ...(await odevOtomasyonu(!!body.deneme)) });
  if (is === "temizlik") return json(await temizlikCalistir(!!body.deneme));
  if (is === "epostaGonder") return json(await kuyruguIsle(Math.min(80, num(body.limit, 40))));
  if (is === "epostaDene") {   /* kurulum testi: { is:"epostaDene", alici:"..." } */
    const alici = String(body.alici || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(alici)) return json({ ok: false, mesaj: "alici geçerli bir e-posta olmalı" });
    return json(await epostaGonder({ to_email: alici, subject: "Diji-Medu e-posta testi ✅", html: mailKabugu("E-posta testi", "<p>Bu e-postayı görüyorsan Supabase e-posta gönderimi çalışıyor. 🎉</p>") }));
  }
  if (is === "mailKuyrugu") {
    const { data, error } = await supabase.from("mail_queue").select("id,student_id,kind,to_email,subject,html,text_body").is("sent_at", null).neq("kind", "yeni_ogrenci_yonetici").lt("attempts", 5).lte("send_after", new Date().toISOString()).order("priority",{ascending:false}).order("id").limit(Math.min(80, num(body.limit, 40)));
    if (error) return json({ ok: false, mesaj: error.message }, 500);
    return json({ ok: true, liste: data || [] });
  }
  if (is === "mailSonuc") {
    for (const r of arr(body.sonuclar)) {
      const id = num(r.id); if (!id) continue;
      if (r.ok) await supabase.from("mail_queue").update({ sent_at: new Date().toISOString(), error: null }).eq("id", id);
      else { const { data: m } = await supabase.from("mail_queue").select("attempts").eq("id", id).maybeSingle(); await supabase.from("mail_queue").update({ attempts: num(m?.attempts) + 1, error: String(r.hata || "").slice(0, 300) }).eq("id", id); }
    }
    return json({ ok: true });
  }
  return json({ ok: false, mesaj: "Bilinmeyen otomasyon işi: " + is }, 400);
}

// =====================================================================
// [v3.6] ENERJİ: tavan 30, her 15 dakikada +1 (sunucu hesaplar)
// =====================================================================
const ENERJI_TAVAN = 25, ENERJI_DOLUM_DK = 15;
function energyCapacity(s: any) { const cap=Number(s?.energy_max); return Number.isSafeInteger(cap)&&cap>0?cap:ENERJI_TAVAN; }
async function enerjiYenile(s: any) {
  const max = energyCapacity(s), simdi = Date.now(), adimMs = ENERJI_DOLUM_DK * 60000;
  const son = s.energy_updated_at ? Date.parse(s.energy_updated_at) : simdi;
  if (Number(s.energy) >= max) {
    if (!s.energy_updated_at || simdi - son > adimMs) {
      s.energy_updated_at = new Date(simdi).toISOString();
      await supabase.from("students").update({ energy_updated_at: s.energy_updated_at }).eq("id", s.id);
    }
    return s;
  }
  /* [v4.6] Sayaç hiç başlamamışsa şimdi başlat (yoksa dolum hiç işlemiyordu) */
  if (!s.energy_updated_at) {
    s.energy_updated_at = new Date(simdi).toISOString();
    await supabase.from("students").update({ energy_updated_at: s.energy_updated_at }).eq("id", s.id);
    return s;
  }
  const adim = Math.floor((simdi - son) / adimMs);
  if (adim <= 0) return s;
  const yeni = Math.min(max, Number(s.energy) + adim);
  const zaman = new Date(yeni >= max ? simdi : son + adim * adimMs).toISOString();
  await supabase.from("students").update({ energy: yeni, energy_updated_at: zaman }).eq("id", s.id);
  if (yeni !== s.energy) await supabase.from("energy_transactions").insert({ student_id: s.id, change_amount: yeni - s.energy, balance_after: yeni, reason: "dolum" });
  s.energy = yeni; s.energy_updated_at = zaman;
  return s;
}

// =====================================================================
// EKONOMİ SUNUCUDA: altın, seri dondurucu ve satın alınan karakterler.
// Öğrenci kaydı bu alanları artıramaz. Artış yalnızca sunucu
// işlemleriyle olur (altın kazanma, mağaza satın alma, sandık, parkur hediyesi).
// =====================================================================
const DONDURUCU_FIYAT = 150, DONDURUCU_MAX = 2;
const ENERJI_PAKET_KUCUK = { fiyat: 15, miktar: 5 }, ENERJI_PAKET_TAM_FIYAT = 60, ENERJI_SATIN_GUNLUK = 3;
const TEK_SEFERDE_ALTIN = 500;
function ekonomiAl(y: any) {
  y = y && typeof y === "object" ? y : {};
  return { altin: Math.max(0, Math.floor(num(y.altin))), dondurucu: Math.max(0, Math.floor(num(y.dondurucu))),
    krkSatin: Array.isArray(y.krkSatin) ? y.krkSatin.map(String) : [], ekoSurum: Math.max(0, Math.floor(num(y.ekoSurum))) };
}
/* Öğrencinin gönderdiği kayıtta ekonomi alanlarını sunucudaki değerlere göre düzelt */
function ekonomiKoru(value: any, e: any) {
  const s = ekonomiAl(e), c = ekonomiAl(value);
  /* Cihaz yeni sürümü kullanıyorsa (ekoV 2) ve son sunucu işlemini görmüşse altın harcamalarını kabul et.
     Eski sürümdeki cihazların ekonomi alanları tamamen yok sayılır: ne harcayabilir ne kazanabilir, sunucudaki değer korunur. */
  const guncel = !!e && value.ekoV === 2 && c.ekoSurum >= s.ekoSurum;
  value.altin = guncel ? Math.min(c.altin, s.altin) : s.altin;
  value.dondurucu = s.dondurucu;
  delete value.jokerEnv; delete value.jokerStok; delete value.dmExtraJoker;
  value.krkSatin = s.krkSatin;
  if (Array.isArray(e?.kafaPurchases)) value.kafaPurchases=e.kafaPurchases;
  else delete value.kafaPurchases;
  value.ekoSurum = s.ekoSurum;
  if (e && e.dmAltinGun) value.dmAltinGun = e.dmAltinGun; else delete value.dmAltinGun;
}
const ekonomiCevap = (y: any) => { const x = ekonomiAl(y); return { altin: x.altin, dondurucu: x.dondurucu, krkSatin: x.krkSatin, ekoSurum: x.ekoSurum }; };
async function yoOku(sid: string) {
  const { data } = await supabase.from("extra_data").select("value,updated_at").eq("student_id", sid).eq("key_name", "yo").maybeSingle();
  let y: any = data?.value || null; if (typeof y === "string") { try { y = JSON.parse(y); } catch (_) { y = null; } }
  return { y, satir: data };
}
/* Kayıt üzerinde güvenli değişiklik: arada başka bir yazma olduysa yeniden dener (iyimser kilit) */
async function ekonomiGuncelle(sid: string, fn: (y: any) => any, surumArttir = true): Promise<any> {
  for (let deneme = 0; deneme < 4; deneme++) {
    const { y: okunan, satir } = await yoOku(sid);
    const y: any = { ...(okunan || {}) };
    const sonuc = await fn(y);
    if (sonuc && sonuc.hata) return { ...sonuc, y: okunan || {} };
    if (surumArttir) y.ekoSurum = Math.max(0, Math.floor(num(y.ekoSurum))) + 1;
    const simdi = new Date(Math.max(Date.now(),(Date.parse(satir?.updated_at||'')||0)+1)).toISOString();
    const q = satir
      ? supabase.from("extra_data").update({ value: y, updated_at: simdi }).eq("student_id", sid).eq("key_name", "yo").eq("updated_at", satir.updated_at).select("student_id")
      : supabase.from("extra_data").insert({ student_id: sid, key_name: "yo", value: y, updated_at: simdi }).select("student_id");
    const { data, error } = await q;
    if (!error && data && data.length) {
      await supabase.from("students").update({ gold: Math.max(0, Math.floor(num(y.altin))) }).eq("id", sid);
      return { ...(sonuc || {}), ok: true, y };
    }
  }
  return { hata: "Şu anda işlem yapılamadı, tekrar dene.", y: {} };
}
function dolumBilgi(s: any) {
  const max = energyCapacity(s);
  if (Number(s.energy) >= max) return { sonrakiDk: 0, sonrakiSn: 0, dolumDk: ENERJI_DOLUM_DK };
  const son = s.energy_updated_at ? Date.parse(s.energy_updated_at) : Date.now();
  const kalanMs = Math.max(0, son + ENERJI_DOLUM_DK * 60000 - Date.now());
  return { sonrakiDk: Math.ceil(kalanMs / 60000), sonrakiSn: Math.ceil(kalanMs / 1000), dolumDk: ENERJI_DOLUM_DK };
}

// =====================================================================
// [v3] GOOGLE SHEETS → SUPABASE AKTARIMI
// Sadece Supabase'de IMPORT_TOKEN gizli değeri tanımlıysa çalışır.
// Aktarım bitince bu gizli değeri silin.
// =====================================================================
async function iceAktar(body: any) {
  const tablo = String(body.tablo || ""), rows: any[] = Array.isArray(body.satirlar) ? body.satirlar : [], ilk = !!body.ilkParca;
  const r = { tablo, gelen: rows.length, eklenen: 0, guncellenen: 0, atlanan: 0, hatalar: [] as string[] };
  const hata = (m: string) => { if (r.hatalar.length < 15) r.hatalar.push(m); };
  const { data: ogr } = await supabase.from("students").select("id,username,status,profile,selected_class");
  const idx = new Map<string, any>(); for (const s of ogr || []) idx.set(encName(s.username), s);
  const bul = (ad: any) => idx.get(encName(ad));
  const yok = (ad: any) => { r.atlanan++; hata("Öğrenci bulunamadı: " + ad); };
  const gun = (v: any) => { const s = String(v || "").trim(); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const d = new Date(s); return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10); };
  const zaman = (v: any) => { const d = new Date(String(v || "")); return isNaN(d.getTime()) ? null : d.toISOString(); };
  const evet = (v: any) => ["true", "evet", "1", "x", "✓", "✔", "tamamlandi", "tamamlandı", "acik", "açık", "aktif", "yes", "okundu"].includes(encName(v));
  const adlar = (v: any) => String(v || "").split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
  async function topluEkle(t: string, l: any[]) {
    for (let i = 0; i < l.length; i += 200) {
      const { error } = await supabase.from(t).insert(l.slice(i, i + 200));
      if (error) hata(`${t}: ${error.message}`); else r.eklenen += l.slice(i, i + 200).length;
    }
  }
  async function profilYaz(s: any, ek: any) {
    const p = (s.profile && typeof s.profile === "object") ? { ...s.profile } : {};
    Object.assign(p, ek); s.profile = p;
    const { error } = await supabase.from("students").update({ profile: p }).eq("id", s.id);
    if (error) hata(error.message); else r.guncellenen++;
  }
  async function seviyeEkle(l: any[]) {
    for (let i = 0; i < l.length; i += 200) {
      const { error } = await supabase.from("level_completions").upsert(l.slice(i, i + 200), { onConflict: "student_id,mode,class_no,unit_no,level_no", ignoreDuplicates: true });
      if (error) hata("level_completions: " + error.message); else r.eklenen += l.slice(i, i + 200).length;
    }
  }
  const { data: ogrt } = await supabase.from("teachers").select("id").eq("username", "teacher").maybeSingle();

  switch (tablo) {
    case "Puanlama": {
      const { data: m } = await supabase.from("teacher_reports").select("id,student_id,report_date");
      const var_ = new Map((m || []).map((x: any) => [x.student_id + "|" + String(x.report_date).slice(0, 10), x.id]));
      const son = new Map<string, any>(); let tarihsiz = 0, tekrar = 0;
      for (const x of rows) {
        const s = bul(x.ogrenci), t = gun(x.tarih); if (!s) { yok(x.ogrenci); continue; } if (!t) { tarihsiz++; r.atlanan++; continue; }
        const k = s.id + "|" + t; if (son.has(k)) tekrar++;
        son.set(k, { student_id: s.id, teacher_id: ogrt?.id || null, report_date: t, genel_score: num(x.genel), vocabulary_score: num(x.vocabulary), speaking_score: num(x.konusma), reading_score: num(x.okuma), writing_score: num(x.yazma), grammar_score: num(x.grammar), exam_score: num(x.deneme_puan), last_attempt: num(x.deneme_puan) > 0 });
      }
      const ekle: any[] = [];
      for (const [k, satir] of son) {
        const id = var_.get(k);
        if (id) { const { error } = await supabase.from("teacher_reports").update(satir).eq("id", id); if (error) hata(error.message); else r.guncellenen++; }
        else ekle.push(satir);
      }
      await topluEkle("teacher_reports", ekle);
      if (tekrar) hata(`${tekrar} satır aynı öğrenci ve günün tekrarıydı, en son kayıt kullanıldı`);
      if (tarihsiz) hata(`${tarihsiz} satırda tarih yok`);
      r.atlanan += tekrar;
      break;
    }
    case "Kitaplar": case "Dersler": {
      const g = new Map<string, any[]>();
      for (const x of rows) { const s = bul(x.ogrenci); if (!s) { yok(x.ogrenci); continue; } if (!g.has(s.id)) g.set(s.id, []); g.get(s.id)!.push(x); }
      const bugun = new Date().toISOString().slice(0, 10);
      for (const [id, l] of g) {
        const s = (ogr || []).find((x: any) => x.id === id);
        l.sort((a, b) => String(gun(a.tarih)).localeCompare(String(gun(b.tarih))));
        if (tablo === "Kitaplar") { const k = l[l.length - 1]; await profilYaz(s, { kitapBilgi: { kitapAdi: String(k.son_kitap_adi || ""), sayfa: num(k.son_kitap_sayfa), hedef: num(k.son_kitap_hedef, 40) || 40, okunanSayisi: num(k.okunan_kitap_sayisi, 1) } }); }
        else {
          const gecmis = l.filter(x => (gun(x.tarih) || "") <= bugun), gelecek = l.filter(x => (gun(x.tarih) || "") > bugun);
          const a1 = gecmis[gecmis.length - 1], a2 = gelecek[0];
          await profilYaz(s, { dersler: [{ tarih: a1 ? gun(a1.tarih) : "", durum: a1 ? a1.durum : "" }, { tarih: a2 ? gun(a2.tarih) : "", durum: a2 ? a2.durum : "sonraki" }] });
        }
      }
      break;
    }
    case "EkVeri": {
      const { data: m } = await supabase.from("extra_data").select("student_id,key_name,value");
      const var_ = new Map((m || []).map((x: any) => [x.student_id + "|" + x.key_name, x.value]));
      for (const x of rows) {
        const s = bul(x.ogrenci); if (!s) { yok(x.ogrenci); continue; }
        const key = String(x.anahtar || "").trim(); if (!key) { r.atlanan++; continue; }
        let v: any; try { v = JSON.parse(x.deger); } catch (_) { v = x.deger; }
        const eski: any = var_.get(s.id + "|" + key);
        if (eski && typeof eski === "object" && v && typeof v === "object" && num(eski.guncelleme) >= num(v.guncelleme)) { r.atlanan++; continue; }
        const { error } = await supabase.from("extra_data").upsert({ student_id: s.id, key_name: key, value: v, updated_at: zaman(x.guncelleme) || new Date().toISOString() }, { onConflict: "student_id,key_name" });
        if (error) hata(error.message); else r.eklenen++;
        if (key === "yo" && v && typeof v === "object" && v.lig) await profilYaz(s, { lig: v.lig });
      }
      break;
    }
    case "BuyuIlerleme": case "KonusmaSeviyeIlerleme": {
      const mode = tablo === "BuyuIlerleme" ? "buyu" : "konusma", l: any[] = [];
      for (const x of rows) { const s = bul(x.ogrenci); if (!s) { yok(x.ogrenci); continue; } if (!num(x.seviyeNo)) { r.atlanan++; continue; } l.push({ student_id: s.id, mode, class_no: 0, unit_no: 0, level_no: num(x.seviyeNo) }); }
      await seviyeEkle(l); break;
    }
    case "SeviyeIlerleme": {
      const l: any[] = [];
      for (const x of rows) {
        const s = bul(x.ogrenci); if (!s) { yok(x.ogrenci); continue; }
        if (num(x.secilen_sinif) && !s.selected_class) { await supabase.from("students").update({ selected_class: num(x.secilen_sinif) }).eq("id", s.id); s.selected_class = num(x.secilen_sinif); }
        if (!evet(x.tamamlandi_mi)) { r.atlanan++; continue; }
        l.push({ student_id: s.id, mode: "external", class_no: num(x.sinif), unit_no: num(x.unite), level_no: num(x.seviye) });
      }
      await seviyeEkle(l); break;
    }
    case "AktiviteKartlari": {
      if (ilk) await supabase.from("word_cards").delete().gte("class_no", -1);
      await topluEkle("word_cards", rows.filter(x => x.dis_link).map(x => ({ class_no: num(x.sinif), unit_no: num(x.unite), level_no: num(x.seviye), button_name: String(x.buton_adi || ""), external_link: String(x.dis_link) })));
      break;
    }
    case "Rozetler": {
      if (ilk) await supabase.from("badges").delete().gte("required_points", -1000);
      await topluEkle("badges", rows.filter(x => x.rozetAdi).map(x => ({ student_name: String(x.ogrenciAdi || "").trim() || null, name: String(x.rozetAdi), required_points: num(x.gerekliPuan), emoji: String(x.emoji || "🏅") })));
      break;
    }
    case "KonusmaEsAnlamlar": {
      if (ilk) await supabase.from("speech_synonyms").delete().neq("english", "");
      const wb = await hepsiniGetir(() => supabase.from("word_bank").select("english,turkish").order("english"));
      const tr = new Map<string, string[]>(); for (const w of wb || []) { const k = encName(w.turkish); if (!tr.has(k)) tr.set(k, []); tr.get(k)!.push(String(w.english)); }
      const l: any[] = [];
      let bos = 0, esz = 0;
      for (const x of rows) {
        if (!String(x.alternatifler || "").trim()) { r.atlanan++; bos++; continue; }
        const en = tr.get(encName(x.turkce)); if (!en) { r.atlanan++; esz++; if (esz <= 5) hata("Kelime bankasında yok: " + x.turkce); continue; }
        for (const e of en) l.push({ english: e, turkish: String(x.turkce), alternatives: String(x.alternatifler) });
      }
      await topluEkle("speech_synonyms", l);
      if (bos) hata(`${bos} satırın alternatifi boş`); if (esz) hata(`${esz} satır kelime bankasıyla eşleşmedi`);
      break;
    }
    case "Kategoriler": {
      if (ilk) await supabase.from("activity_categories").delete().neq("name", "");
      await topluEkle("activity_categories", [...new Set(rows.map(x => String(x.kategori_adi || "").trim()).filter(Boolean))].map(name => ({ name })));
      break;
    }
    case "OzellikIzinleri": {
      for (const x of rows) {
        const code = String(x.ozellikKodu || "").trim(); if (!code) { r.atlanan++; continue; }
        const satir = { code, name: code, target_type: String(x.hedefTipi || "tumogrenciler"), target_value: String(x.hedefDegeri || ""), enabled: evet(x.durum), updated_at: new Date().toISOString() };
        const { data: v } = await supabase.from("feature_flags").select("id").eq("code", code).eq("target_type", satir.target_type).eq("target_value", satir.target_value).limit(1);
        const { error } = v && v.length ? await supabase.from("feature_flags").update(satir).eq("id", v[0].id) : await supabase.from("feature_flags").insert(satir);
        if (error) hata(error.message); else r.eklenen++;
      }
      break;
    }
    case "PlanSayfa": {
      const g = new Map<string, any[]>();
      for (const x of rows) { const k = String(x.Plankodu || "").trim(); if (!k || !num(x.Hafta)) { r.atlanan++; continue; } if (!g.has(k)) g.set(k, []); g.get(k)!.push(x); }
      for (const [kod, l] of g) {
        l.sort((a, b) => num(a.Hafta) - num(b.Hafta));
        const plan_data = l.map(x => ({ hafta: num(x.Hafta), aciklama: String(x["Açıklama"] || x.Aciklama || "") }));
        const { data: v } = await supabase.from("annual_plans").select("id").eq("plan_code", kod).maybeSingle();
        const up = v ? await supabase.from("annual_plans").update({ plan_data, total_weeks: plan_data.length, title: kod }).eq("id", v.id).select("id").single() : await supabase.from("annual_plans").insert({ plan_code: kod, title: kod, total_weeks: plan_data.length, plan_data }).select("id").single();
        if (up.error) { hata(up.error.message); continue; }
        r.eklenen++;
        const ilerleme: any[] = [];
        for (const x of l) for (const ad of adlar(x.Onaylananlar)) { const s = bul(ad); if (s) ilerleme.push({ student_id: s.id, plan_id: up.data.id, week_no: num(x.Hafta), completed: true }); }
        if (ilerleme.length) { const { error } = await supabase.from("student_plan_progress").upsert(ilerleme, { onConflict: "student_id,plan_id,week_no" }); if (error) hata("plan ilerleme: " + error.message); else r.guncellenen += ilerleme.length; }
      }
      break;
    }
    case "Etkinlikler": case "Videolar": {
      const video = tablo === "Videolar";
      const onaylilar = (ogr || []).filter((s: any) => s.status === "approved");
      for (const x of rows) {
        let kayit: any;
        if (video) {
          if (!x.videoLink) { r.atlanan++; continue; }
          const satir = { title: String(x.baslik || "Video"), url: String(x.videoLink), description: String(x.aciklama || ""), category: String(x.kategori || "Genel"), external_row_index: num(x._satir), content: { siraNo: num(x.siraNo) }, active: true };
          const { data: v } = await supabase.from("videos").select("id").eq("external_row_index", satir.external_row_index).maybeSingle();
          const s2 = v ? await supabase.from("videos").update(satir).eq("id", v.id).select("id").single() : await supabase.from("videos").insert(satir).select("id").single();
          if (s2.error) { hata(s2.error.message); continue; } kayit = s2.data;
        } else {
          const code = String(x.etkinlikKodu || "").trim() || ("sheet_" + x._satir);
          const { data: v } = await supabase.from("activities").select("id,content").eq("code", code).maybeSingle();
          const satir = { code, display_name: String(x.gorunenAd || code), category: String(x.kategori || "Genel"), external_link: String(x.disLink || ""), teacher_comment: String(x.ogretmenYorumu || ""), content: { ...((v && v.content) || {}), siraNo: num(x.siraNo), _sourceRow: num(x._satir) }, active: true };
          const s2 = v ? await supabase.from("activities").update(satir).eq("id", v.id).select("id").single() : await supabase.from("activities").insert(satir).select("id").single();
          if (s2.error) { hata(s2.error.message); continue; } kayit = s2.data;
        }
        r.eklenen++;
        const hedef = adlar(x.ogrenciAdi).some(a => encName(a) === "herkes") ? onaylilar : adlar(x.ogrenciAdi).map(bul).filter(Boolean);
        for (const s of hedef) {
          if (video) await supabase.from("student_videos").upsert({ student_id: s.id, video_id: kayit.id }, { onConflict: "student_id,video_id", ignoreDuplicates: true });
          else { const { data: v } = await supabase.from("student_activities").select("id").eq("student_id", s.id).eq("activity_id", kayit.id).limit(1); if (!v || !v.length) await supabase.from("student_activities").insert({ student_id: s.id, activity_id: kayit.id, status: "assigned" }); }
          r.guncellenen++;
        }
      }
      break;
    }
    case "Dogru_Yanlis_Sorular": {
      const g = new Map<string, any[]>();
      for (const x of rows) { const k = String(x.etkinlikKodu || "").trim(); if (!k) { r.atlanan++; continue; } if (!g.has(k)) g.set(k, []); g.get(k)!.push(x); }
      for (const [code, l] of g) {
        const questions = l.sort((a, b) => num(a.siraNo) - num(b.siraNo)).map(x => ({ siraNo: num(x.siraNo), gorselLink: String(x.gorselLink || ""), dinlemeMetni: String(x.dinlemeMetniEN || ""), dogruCevap: encName(x.dogruCevap).startsWith("d") ? "dogru" : "yanlis" }));
        const { data: v } = await supabase.from("activities").select("id,content").eq("code", code).maybeSingle();
        const { error } = v ? await supabase.from("activities").update({ content: { ...(v.content || {}), questions } }).eq("id", v.id) : await supabase.from("activities").insert({ code, display_name: code, category: "Etkinlikler", content: { questions }, active: false });
        if (error) hata(error.message); else r.eklenen++;
      }
      break;
    }
    case "Etkinlik_Yapilan": case "Video_Izlenenler": {
      const video = tablo === "Video_Izlenenler";
      const { data: liste } = video ? await supabase.from("videos").select("id,external_row_index") : await supabase.from("activities").select("id,content");
      for (const x of rows) {
        const s = bul(x.ogrenciAdi); if (!s) { yok(x.ogrenciAdi); continue; }
        const i = num(video ? x.videoSatirIndex : x.etkinlikSatirIndex), t = zaman(video ? x.izlenmeTarihi : x.yapilmaTarihi) || new Date().toISOString();
        const k = (liste || []).find((y: any) => video ? Number(y.external_row_index) === i : Number(y.content?._sourceRow) === i);
        if (!k) { r.atlanan++; hata("Satır eşleşmedi: " + i); continue; }
        if (video) { const { error } = await supabase.from("student_videos").upsert({ student_id: s.id, video_id: k.id, watched_at: t }, { onConflict: "student_id,video_id" }); if (error) hata(error.message); else r.eklenen++; }
        else {
          const { data: v } = await supabase.from("student_activities").select("id").eq("student_id", s.id).eq("activity_id", k.id).limit(1);
          const { error } = v && v.length ? await supabase.from("student_activities").update({ status: "completed", completed_at: t }).eq("id", v[0].id) : await supabase.from("student_activities").insert({ student_id: s.id, activity_id: k.id, status: "completed", completed_at: t });
          if (error) hata(error.message); else r.eklenen++;
        }
      }
      break;
    }
    case "Akis_Olaylari": {
      const { data: m } = await supabase.from("feed_events").select("student_id,target_student_id").eq("event_type", "takip");
      const var_ = new Set((m || []).map((x: any) => x.student_id + "|" + x.target_student_id)), l: any[] = [];
      for (const x of rows) {
        if (encName(x.Tur) !== "takip" || !evet(x.Aktif === "" ? "true" : x.Aktif)) { r.atlanan++; continue; }
        const s = bul(x.Kaynak), t = bul(x.Hedef); if (!s || !t) { r.atlanan++; continue; }
        if (var_.has(s.id + "|" + t.id)) { r.atlanan++; continue; } var_.add(s.id + "|" + t.id);
        l.push({ student_id: s.id, target_student_id: t.id, event_type: "takip", payload: { target_name: t.username }, created_at: zaman(x.Zaman) || new Date().toISOString() });
      }
      await topluEkle("feed_events", l); break;
    }
    case "Sohbet": {
      const { data: m } = await supabase.from("chat_messages").select("student_id,created_at,message");
      const var_ = new Set((m || []).map((x: any) => x.student_id + "|" + String(x.created_at).slice(0, 16) + "|" + x.message)), l: any[] = [];
      for (const x of rows) {
        const s = bul(x.ogrenci); if (!s) { yok(x.ogrenci); continue; }
        const t = zaman(x.tarih) || new Date().toISOString(), k = s.id + "|" + t.slice(0, 16) + "|" + x.mesaj;
        if (!x.mesaj || var_.has(k)) { r.atlanan++; continue; } var_.add(k);
        l.push({ student_id: s.id, sender_role: /ogretmen|öğretmen|teacher/i.test(String(x.gonderen)) ? "teacher" : "student", message: String(x.mesaj), created_at: t, read_at: evet(x.okundu) ? t : null });
      }
      await topluEkle("chat_messages", l); break;
    }
    case "Bildirimler": {
      const { data: m } = await supabase.from("notifications").select("recipient_student_id,type,created_at");
      const var_ = new Set((m || []).map((x: any) => x.recipient_student_id + "|" + x.type + "|" + String(x.created_at).slice(0, 16))), l: any[] = [];
      for (const x of rows) {
        const s = bul(x.alici); if (!s) { r.atlanan++; continue; }
        const t = zaman(x.tarih) || new Date().toISOString(), k = s.id + "|" + x.tur + "|" + t.slice(0, 16);
        if (var_.has(k)) { r.atlanan++; continue; } var_.add(k);
        const g = bul(x.gonderen);
        l.push({ recipient_student_id: s.id, sender_student_id: g ? g.id : null, type: String(x.tur || "bilgi"), message: String(x.metin || ""), created_at: t, read_at: evet(x.okundu) ? t : null });
      }
      await topluEkle("notifications", l); break;
    }
    default: return json({ ok: false, mesaj: "Bu sekme aktarılmıyor: " + tablo }, 400);
  }
  return json({ ok: true, ...r });
}

const teacherPortal=teacherPortalAPI({db:supabase,json,hash:sha256,hashPassword,verifyPassword,issueSession,mailShell:mailKabugu,escape:hk,queue:kuyrugaEkle,codeKey:adminKey,welcome:(s:any)=>onboarding.welcome(s)});
const smartboard=smartboardAPI({db:supabase,json,hash:sha256,hashPassword,issueSession,codeKey:adminKey});
const parentCenter=parentCenterAPI({db:supabase,json,hash:sha256,hashPassword,verifyPassword,queue:kuyrugaEkle,escape:hk,mailShell:mailKabugu,auth,issueSession,secret:adminKey,getAssignmentAdminIds:async()=>(await yoneticiler()).ids,eligibleForParentCode:(student:any)=>!isDemo(student)});
const onboarding = onboardingAPI({db:supabase,json,hash:sha256,studentByName,verifyPassword,attempts:denemeSay,audit:denemeYaz,sendQueued:kuyrukSatiriGonder,mailShell:mailKabugu,escape:hk,issueSession,afterVerified:(sid:string)=>teacherPortal.ensureCode(sid)});

/* [20 Eki 2026, kullanıcı onaylı] "teacher" hesabı panelde her şeye erişir: yalnızca öğrenci
   hesabıyla çalışan bir özellik öğretmeni "öğrenci oturumu/hesabı gerekli" diye reddederse, aynı
   istek tam yetkili demo öğrenci kimliğiyle (dijimedu_demo) yeniden çalıştırılır. Demo kısıtları
   (öğretmene mesaj, şifre, e-posta) geçerli kalır; öğretmen paneli işlemleri değişmez. */
const authSeen = new WeakMap<Request, any>();
const OGRENCI_GEREKLI = /öğrenci (oturumu|yetkisi|hesabı)|aktif öğrenci hesabı|öğrenciler içindir|önce giriş yapmalısın/i;
const tamYetkiliOgretmen = (a: any) => a?.role === "teacher" && String(a.ogretmenKullanici || "").toLowerCase() === "teacher";
async function handle(req: Request, proxy: any = null) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if(!["GET","POST"].includes(req.method))return json({ok:false,mesaj:"İstek yöntemi desteklenmiyor."},405);
  const url = new URL(req.url);
  let body: any = {};
  if (req.method === "POST") {
    // Signature-gated bulk imports retain a bounded larger allowance.
    const importSigned=String(req.headers.get("x-diji-import")||"")!==""
       &&String(req.headers.get("x-diji-import"))===String(Deno.env.get("IMPORT_TOKEN")||"")
       &&String(Deno.env.get("IMPORT_TOKEN")||"").length>=20;
    const input=await readJsonBounded(req,importSigned?4194304:262144);
    if(!input.ok)return json({ok:false,mesaj:input.status===413?"İstek çok büyük.":"Geçersiz JSON isteği."},input.status);
    body=input.data;
  }
  const q = url.searchParams;
  if (proxy) {
    if (encName(String(body.ogrenci || "")) === "teacher") body.ogrenci = DEMO_USER;
    if (encName(String(q.get("ogrenci") || "")) === "teacher") q.set("ogrenci", DEMO_USER);
  }
  // KOK was an internal cache label accidentally sent by older clients.
  const requestedOp = String(body.islem || q.get("islem") || "").trim();
  const op = requestedOp === "KOK" ? "" : requestedOp;
  if (["sohbetGetir", "sohbetMesajGonder", "ogretmenSohbetAc", "ogretmenSohbetListesi", "ogretmenCevapGonder"].includes(op)) {
    return json({ok:false,status:"error",mesaj:"Öğretmen mesajlaşması kaldırıldı."},410);
  }
  if (/^(?:meteor|papiMeteor)(?:Baslat|Durum|Cevap|Bitir|Siralama)$/i.test(op)) {
    return json({ok:false,hata:"feature_retired",mesaj:"Meteor Düellosu kaldırıldı."},410);
  }
  if (["enerjiGonder","hazirMesajGonder","aksesuarHediye","aksesuarKatalog"].includes(op) || (op==="bildirimGonder" && ["mesaj","hediye","enerji"].includes(String(body.tur??q.get("tur")??"").trim().toLowerCase()))) return json({ok:false,status:"error",hata:"feature_retired",mesaj:"Öğrenciler arası mesaj ve hediye gönderimi kaldırıldı."},410);
  if ((op === "ekonomi" && body.is === "karakterAl") || op === "karakterAl" || (["reklamHakki","reklamOdulu"].includes(op) && body.urun?.tip === "karakter")) return json({ok:false,mesaj:"Karakter koleksiyonu kaldırıldı."},410);
  const rate=async(scope:string,value:string,max:number,seconds:number)=>{
    const key="shield:"+await sha256(scope+"|"+value);
    const {data,error}=await supabase.rpc("dm_security_rate_check",
      {bucket_key:key,max_hits:max,window_seconds:seconds});
    if(error||!data||typeof data.allowed!=="boolean") return json({ok:false,mesaj:"Güvenlik kontrolü şu anda tamamlanamadı."},503);
    if(data?.allowed===false){
      const response=json({ok:false,mesaj:"Çok fazla istek gönderildi. Kısa bir süre sonra tekrar dene."},429);
      response.headers.set("Retry-After",String(Math.max(1,Math.min(86400,Number(data.retryAfter)||60))));
      return response;
    }
    return null;
  };
  if(['konuOyunBaslat','konuOyunBitir'].includes(op)){const denied=await rate('ip:'+op,istemciIp(req),op==='konuOyunBaslat'?60:80,300);if(denied)return denied;}
  const guestIdentity=String(body.ogrenci||body.ogrenciAdi||body.kullanici||body.kullaniciAdi||"");
  for(const p of anonymousBudgets(op,istemciIp(req),guestIdentity)){
    const denied=await rate(p.scope,p.value,p.max,p.seconds);
    if(denied)return denied;
  }
  if(portalOps.has(op)){
    if(op==='teacherPortalLogin'){const globalDeny=await rate('teacher-portal-global-login','all',120,900);if(globalDeny)return globalDeny;}
    const key=op==='teacherPortalLogin'?String(body.code||''):String(body.username||body.t||istemciIp(req));
    const denied=await rate('teacher-portal:'+op,istemciIp(req)+'|'+await sha256(key),op==='teacherPortalLogin'?4:op==='teacherPortalResetRequest'?3:60,900);if(denied)return denied;
    if(['teacherPortalLogin','teacherPortalResetRequest','teacherPortalReset'].includes(op)){const ipDeny=await rate('teacher-portal-ip:'+op,istemciIp(req),op==='teacherPortalLogin'?6:20,900);if(ipDeny)return ipDeny;}
  }
  if(smartboardOps.has(op)){
    const ip=istemciIp(req);
    const hasManual=Boolean(String(body.manualCode||body.code||'').trim())&&!String(body.pairToken||'').trim();
    if(op==='smartboardCreate'){
      const denied=await rate('smartboard:create',ip,20,300);if(denied)return denied;
    }else if(op==='smartboardPoll'){
      const denied=await rate('smartboard:poll',ip,120,300);if(denied)return denied;
    }else if((op==='smartboardInspect'||op==='smartboardApprove')&&hasManual){
      const ipDeny=await rate('smartboard:manual-ip',ip,8,300);if(ipDeny)return ipDeny;
      if(body.t){const accDeny=await rate('smartboard:manual-tok',await sha256(String(body.t)),8,300);if(accDeny)return accDeny;}
    }else if(op==='smartboardInspect'||op==='smartboardApprove'){
      const denied=await rate('smartboard:'+op,ip,30,300);if(denied)return denied;
    }else{
      const denied=await rate('smartboard:'+op,ip,40,300);if(denied)return denied;
    }
  }
  const parentResponse=await parentCenter.handle(req,op,body,rate,istemciIp(req));
  if(parentResponse)return parentResponse;
  if(op === "okumaGrubu") return readBatch(req,body,handle,json);

  const onboardingResponse = await onboarding.handle(req,op,body);
  if(onboardingResponse)return onboardingResponse;

  const contentProblem=moderationIssue(op,body,q);
  if(contentProblem)return json({ok:false,status:'error',hata:'content_filter',message:'Bu içerik paylaşılamıyor. Saygılı bir dil kullan; açık paylaşımlara iletişim bilgisi ekleme.',mesaj:'Bu içerik paylaşılamıyor. Saygılı bir dil kullan; açık paylaşımlara iletişim bilgisi ekleme.'},400);
  // Google Auth is an additional student login method; Apple shares verified provider identity handling.
  if (op === "googleDurum") {
    const { error } = await supabase.from("student_google_accounts").select("auth_user_id").limit(0);
    return json({ hazir: !error });
  }
  if (["googleGiris","googleBagla","googleKayit","appleGiris","appleKayit"].includes(op)) {
    const provider=op.startsWith("apple")?"apple":"google";
    if (req.method !== "POST") return json({ ok: false, mesaj: "POST gerekli." }, 405);
    const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer) return json({ ok: false, mesaj: "Google oturumu gerekli." }, 401);
    const { data: identity, error: identityError } = await supabase.auth.getUser(bearer);
    const user = identity?.user;
    // Never trust a client-supplied email, name or user_metadata for ownership.
    if (identityError || !user || !user.identities?.some(i => i.provider === provider))
      return json({ ok: false, mesaj: "Geçerli bir Google oturumu gerekli." }, 401);
    const { data: mapping, error: mappingError } = await supabase.from("student_google_accounts")
      .select("student_id").eq("auth_user_id", user.id).maybeSingle();
    if (mappingError) return json({ ok: false, mesaj: "Google girişi henüz hazır değil." }, 503);
    let studentId = mapping?.student_id;
    if (op === "googleKayit" || op === "appleKayit") {
      if (studentId) return json({ ok: false, mesaj: "Bu Google hesabı zaten kayıtlı. Google ile giriş düğmesini kullan; onay bekliyorsa öğretmenin onayını bekle." }, 409);
      /* [v5.0] Kullanıcı adı takma ad; gerçek ad ayrı alanda, sadece öğretmen görür */
      const username = String(body.ogrenciAdi || "").trim();
      if (!TAKMA_AD.test(username))
        return json({ ok: false, mesaj: "Kullanıcı adı 3-20 karakter olmalı; harf, rakam, nokta, alt çizgi ya da tire kullanabilirsin. Boşluk olmaz." }, 400);
      const adSoyad = String(body.adSoyad || "").trim().replace(/\s+/g, " ");
      if ((body.registrationVersion!==2||body.requestTeacherAccess===true||adSoyad)&&!AD_SOYAD.test(adSoyad))
        return json({ ok: false, mesaj: "Öğrencinin adını ve soyadını yaz (sadece harf, 3-60 karakter)." }, 400);
      if (adSoyad&&sadeHarf(username) === sadeHarf(adSoyad))
        return json({ ok: false, mesaj: "Kullanıcı adın gerçek adınla aynı olmasın. Herkesin göreceği bir takma ad seç." }, 400);
      const telHam = String(body.telefon || "").replace(/\D/g, "");
      const tel = /^5\d{9}$/.test(telHam) ? "0" + telHam : /^05\d{9}$/.test(telHam) ? telHam : /^905\d{9}$/.test(telHam) ? "0" + telHam.slice(2) : "";
      const email = String(body.email || "").trim();
    {const mailCheck=await validateRegistrationEmail(email);if(!mailCheck.ok)return json({ok:false,status:"error",message:mailCheck.message,mesaj:mailCheck.message},mailCheck.temporary?503:400);}
      const teacherApplication = body.requestTeacherAccess===true;
      if(teacherApplication&&body.englishTeacher!==true)return json({ok:false,status:'error',mesaj:'İngilizce öğretmeni olduğunu onayla.'},400);
      const school=temizMetin(body.okul||"",120).replace(/\s+/g,' ').trim();
      const city=teacherApplication?temizMetin(body.okulIl||"",40).replace(/\s+/g,' ').trim():"";
      const district=teacherApplication?temizMetin(body.okulIlce||"",60).replace(/\s+/g,' ').trim():"";
      if(teacherApplication&&(!city||!district||!school||!tel))return json({ok:false,mesaj:"Öğretmen hesabı için il, ilçe, okul adı ve telefon zorunlu."},400);
      let learnerProfile, sinif;try{learnerProfile=normalizeLearnerProfile(body.learnerProfile,body.sinif,body.ogrenimTuru||"school",{allowUnknownAge:teacherApplication,compactRegistration:body.registrationVersion===2});sinif=learnerClass(learnerProfile,body.sinif,{requireHighGrade:body.registrationVersion===2});}catch(e){return json({ok:false,mesaj:e.message},400);}
      const sube = temizMetin(body.sube, 10).trim();
      if ((telHam||!learnerProfile.version)&&!tel) return json({ ok: false, mesaj: "Geçerli bir telefon numarası yaz (05XX XXX XX XX)." }, 400);
      if (email.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email))
        return json({ ok: false, mesaj: "Geçerli bir e-posta adresi yaz." }, 400);
      const independentLearner=learnerProfile.purpose==="independent";
      if (!learnerProfile.version && !independentLearner && (!Number.isInteger(sinif) || sinif < 1 || sinif > 8 || !sube))
        return json({ ok: false, mesaj: "Öğrencinin sınıfını ve şubesini belirt." }, 400);
      if (body.kvkkOnay !== true) return json({ ok: false, mesaj: "Veli ve bilgilendirme beyanını işaretlemelisin." }, 400);
      const quota=await registrationQuota(req,username,email,user.id);
      if(quota!=="ok")return json({ok:false,mesaj:quota==="limited"?"Çok fazla kayıt denemesi. Daha sonra tekrar dene.":"Kayıt hizmeti geçici olarak yoğun. Biraz sonra tekrar dene."},quota==="limited"?429:503);
      if (await studentByNameGenel(username))
        return json({ ok: false, mesaj: "Bu öğrenci zaten kayıtlı. Mevcut hesabını kullanıcı adı ve şifresiyle bağla." }, 409);
      const { data: ayniOgrt } = await supabase.from("teachers").select("id").ilike("username", likeKacir(username)).limit(1);
      if (ayniOgrt?.length) return json({ ok: false, mesaj: "Bu kullanıcı adı zaten kayıtlı." }, 409);
      const kod = String(body.ogretmenKodu || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      const { ogretmen, sinif: kodSinif } = await kodlaOgretmen(kod);
      if (!learnerProfile.version && independentLearner && kod) return json({ok:false,mesaj:"Öğretmen kodunu kullanmak için okul hesabı seç."},400);
      if (kod && (!ogretmen || ogretmen.active === false))
        return json({ ok: false, mesaj: "Öğretmen kodu bulunamadı. Kodu kontrol et veya boş bırak." }, 400);
      const sinifKontrol = classCodeCheck(kodSinif, sinif);
      if (!sinifKontrol.ok) return json({ ok: false, mesaj: sinifKontrol.mesaj }, 400);
      const payload = { username, password_hash: await hashPassword((crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "")),
        phone: tel, class_no: independentLearner ? null : sinif, branch: independentLearner ? null : (sinifKontrol.branch || sube), email, teacher_id: ogretmen?.id || null };
      // One transaction: failure to bind the Google identity rolls back the new student.
      const { data: createdId, error: createError } = await supabase.rpc("register_google_student", { p_auth_user_id: user.id, p_payload: payload });
      if (createError || !createdId) return json({ ok: false, mesaj: createError?.code === "23505"
        ? "Bu kullanıcı adı zaten kayıtlı. Başka bir takma ad seç ya da mevcut hesabını bağla."
        : "Kayıt tamamlanamadı. Biraz sonra tekrar dene." }, createError?.code === "23505" ? 409 : 503);
      const adYaz = await supabase.from("students").update({ full_name: adSoyad || null, school: teacherApplication?[city,district,school].join(' · '):school || null }).eq("id", createdId);
      if (adYaz.error) console.error("googleKayit full_name", adYaz.error);
      await saveLearnerProfile(supabase,createdId,learnerProfile);
      try{await seedLearningRoute(supabase,createdId,learnerProfile,sinif);}catch(err){console.error('googleKayit route',err);}
      let teacherCode=null;
      if(teacherApplication){try{teacherCode=await teacherPortal.trackSignup(createdId);}catch(err){console.error('oauth teacher signup code',err);}}
      /* Optional, unticked registration checkbox (never a condition of registration): weekly progress / Papi news e-mail. */
      if(body.ilerlemeMailOnay===true){try{const e=String(email||"").trim().toLowerCase();if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){const at=new Date().toISOString();const r=await supabase.from("extra_data").upsert({student_id:createdId,key_name:"progress_mail_consent_v1",value:{at,source:op === "appleKayit" ? "registration_checkbox_apple" : "registration_checkbox_google",email:e},updated_at:at},{onConflict:"student_id,key_name"});if(r?.error)console.error("progress mail consent",r.error.message);}}catch(err){console.error("progress mail consent",err);}}
      if(teacherCode)await yeniOgretmenYoneticiBildirimi({id:createdId,username});
      try { await onboarding.welcome({id:createdId,username,email}); }
      catch (_) { console.error("Google welcome verification could not be queued"); }
      const { data: createdStudent, error: createdStudentError } = await supabase.from("students")
        .select("id,username,status").eq("id", createdId).maybeSingle();
      if (createdStudentError || !createdStudent || createdStudent.status !== "approved")
        return json({ ok: false, mesaj: "Hesabın aktif değil. Öğretmeninle görüş." }, 403);
      const token = await issueSession("student", createdStudent.id);
      return json({ ok: true, kayitOlustu: true, token, rol: "ogrenci", ogrenci: createdStudent.username,
        ...(teacherApplication?{teacherAccount:true,teacherCode}:{}),mesaj: "Kaydın tamamlandı. Hoş geldin!" });
    }
    if (op === "googleBagla") {
      // Linking ALWAYS verifies the existing password, including repeat requests.
      const username = String(body.ogrenci || "").trim();
      const password = String(body.sifre || "");
      const target = encName(username);
      if (!username || !password) return json({ ok: false, mesaj: "Kullanıcı adı ve şifre gerekli." }, 400);
      if (await denemeSay("giris_hata", target, 15) >= 5)
        return json({ ok: false, mesaj: "Çok fazla hatalı deneme. 15 dakika sonra tekrar dene." }, 429);
      const student = await studentByNameGenel(username);
      if (!student || isClassroomGuest(student) || !(await verifyPassword(password, student.password_hash))) {
        await denemeYaz("giris_hata", target);
        return json({ ok: false, mesaj: "Hatalı kullanıcı adı veya şifre." }, 401);
      }
      if (student.status !== "approved") return json({ ok: false, mesaj: "Hesabın aktif değil veya onay bekliyor." }, 403);
      if (studentId && studentId !== student.id)
        return json({ ok: false, mesaj: "Bu Google hesabı başka bir öğrenci hesabına bağlı." }, 409);
      if (!studentId) {
        // Unique constraints prevent both directions of duplicate linking under concurrency.
        const { error } = await supabase.from("student_google_accounts")
          .insert({ auth_user_id: user.id, student_id: student.id });
        if (error) return json({ ok: false, mesaj: "Hesap bağlanamadı; daha önce bağlanmış olabilir. Öğretmeninle görüş." }, 409);
        studentId = student.id;
      }
    }
    if (!studentId) return json({ ok: false, baglantiGerekli: true, mesaj: "Mevcut öğrenci hesabını bir kez doğrula. Puanların ve geçmişin korunacak." });
    const { data: student, error: studentError } = await supabase.from("students")
      .select("id,username,status,frozen_at").eq("id", studentId).maybeSingle();
    if (studentError || !student || student.frozen_at || student.status !== "approved")
      return json({ ok: false, mesaj: "Öğrenci hesabın aktif değil veya onay bekliyor." }, 403);
    const token = await issueSession("student", student.id);
    await supabase.from("students").update({ last_login_at: new Date().toISOString() }).eq("id", student.id);
    return json({ ok: true, token, rol: "ogrenci", ogrenci: student.username });
  }

  // [YAMA 7] Apps Script "gölge" uç noktası KAPATILDI.

  // [v3.2] Zamanlanmış görevler (Apps Script tetikleyicisi çağırır)
  if (op === "otomasyon") return otomasyonIslem(req, body);
  // [v3] Sheets aktarımı (IMPORT_TOKEN tanımlı değilse kapalı)
  if (op === "iceAktar") {
    const beklenen = String(Deno.env.get("IMPORT_TOKEN") || "").trim(), gelen = String(req.headers.get("x-diji-import") || "").trim();
    /* [v4.6] Hata mesajları anahtar hakkında ipucu vermez */
    if (beklenen.length < 20 || !gelen || gelen !== beklenen) return json({ ok: false, mesaj: "Aktarım kapalı ya da anahtar geçersiz." }, 403);
    if (body.islem2 === "ogretmenSifre") {
      const yeni = String(body.yeniSifre || "");
      if (yeni.length < 6) return json({ ok: false, mesaj: "Şifre en az 6 karakter olmalı." }, 400);
      const { data: t } = await supabase.from("teachers").select("id").eq("username", "teacher").maybeSingle();
      if (!t) return json({ ok: false, mesaj: "Öğretmen hesabı bulunamadı." }, 404);
      const up = await supabase.from("teachers").update({ password_hash: await hashPassword(yeni), active: true }).eq("id", t.id);
      if (up.error) return json({ ok: false, mesaj: up.error.message }, 500);
      await supabase.from("portal_sessions").delete().eq("teacher_id", t.id);
      await supabase.from("audit_logs").insert({ actor_role: "admin", operation: "ogretmenSifreBelirle", target: "teacher", payload: {} });
      return json({ ok: true, mesaj: "Öğretmen şifresi güncellendi." });
    }
    return iceAktar(body);
  }
  const a = proxy || await auth(req, body, q);
  const smartboardResponse = await smartboard.handle(op, body, a, req.method); if (smartboardResponse) return smartboardResponse;
  if (a?.session_scope === "smartboard" && !smartboardOperationAllowed(op, { ...Object.fromEntries(q), ...body })) {
    return json({ ok: false, hata: "smartboard_restricted", mesaj: "Bu bölüm akıllı tahtada kapalıdır. Telefonundaki öğretmen panelinden erişebilirsin." }, 403);
  }
  if(retiredStudentOperation(op,body,q,a))return json({ok:false,hata:'oyun_kaldirildi',mesaj:'Bu oyun artık öğrenci hesabında sunulmuyor.'},410);
  const portalResponse=await teacherPortal.handle(op,body,a,req.method);if(portalResponse)return portalResponse;
  if(a?.teacher_portal_access_id&&a.role==="student"&&!portalOperationAllowed(op,{...Object.fromEntries(q),...body}))return json({ok:false,mesaj:"Bu işlem için kişisel hesabına geç."},403);
  authSeen.set(req, a);
  if(['konuOyunBaslat','konuOyunBitir'].includes(op)&&a){const denied=await rate('account:'+op,a.student_id||a.teacher_id,op==='konuOyunBaslat'?30:40,300);if(denied)return denied;}
  if(['arcadeXpClaim','arcadeRoundStart','kafaMarket','kafaDuelFinish','dortnala'].includes(op)&&req.method!=='POST')return json({ok:false,mesaj:'POST gerekli.'},405);
  if(a?.student_id){
    if(op==='dortnala'){const denied=await rate('student:dortnala',a.student_id,150,60);if(denied)return denied;}
    if(['arcadeXpClaim','arcadeRoundStart','kafaMarket','kafaDuelFinish'].includes(op)){const denied=await rate('student:'+op,a.student_id,op==='arcadeXpClaim'?90:30,300);if(denied)return denied;}
    for(const p of authenticatedBudgets(op,a.student_id,body)){
      const denied=await rate(p.scope,p.value,p.max,p.seconds);
      if(denied)return denied;
    }
  }
  if(op==='oturumBilgisi'){
    if(!a)return json({ok:false,mesaj:'Bu hesabın oturumu sona ermiş. Şifrenle yeniden giriş yap.'},401);
    if(a.role==='teacher')return json({ok:true,rol:'ogretmen',ogrenci:a.ogretmenKullanici,expiresAt:a.expires_at,smartboard:a.session_scope==='smartboard',pairingId:a.smartboard_pairing_id||null});
    // auth() already fetched and validated this exact student with the session.
    // Reuse it only when available; keep the previous authoritative fallback.
    const verifiedStudent=a.role==='student'&&a._ogr?.id===a.student_id?a._ogr:null;
    const {data:s,error}=verifiedStudent?{data:verifiedStudent,error:null}:await supabase.from('students').select('username,status').eq('id',a.student_id).maybeSingle();
    if(error)return json({ok:false,mesaj:'Oturum kontrol edilemedi.'},503);
    if(!s||s.status!=='approved')return json({ok:false,mesaj:'Bu hesap artık aktif değil.'},403);
    return json({ok:true,rol:'ogrenci',ogrenci:s.username,expiresAt:a.expires_at});
  }

  const iosAdResponse=['reklamHakki','reklamOdulu'].includes(op)?await iosAdRewards({db:supabase,json,isDemo,items:iosAdItems,catalog:(globalThis as any).DijiProgressionCatalog}).handle(op,body,a,req.method):null;
  if(iosAdResponse)return iosAdResponse;

  // Private classroom play only records verified game rankings: no wallet mutation.
  if(a?.teacher_portal_access_id&&a.role==='student'){
    if(op==='gunlukSeriDurumu')return json({ok:false,mesaj:'Günlük hediye kişisel öğrenci hesabında kullanılabilir.'},403);
    const classroomAllowance={enerjiKalan:25,enerjiMax:25,energy:25,energyMax:25,charged:0};
    if(['enerjiDegistir','enerjiDurumuGetir'].includes(op))return json({ok:true,status:'success',rankingOnly:true,eklenen:0,eklenenEnerji:0,...classroomAllowance});
    if(op==='iletisimDurumu')return json({ok:true,eksik:false,uyari:false,donuk:false});
    if(op==='ekonomi'||op==='ekVeriKaydet'){
      const row=await supabase.from('extra_data').select('value').eq('student_id',a.student_id).eq('key_name','yo').maybeSingle();if(row.error)throw row.error;
      let value=row.data?.value||{};if(typeof value==='string')try{value=JSON.parse(value);}catch{value={};}
      return json({ok:true,status:'success',rankingOnly:true,...classroomAllowance,xp:0,gold:0,eklenen:0,yo:value,ekonomi:ekonomiCevap(value)});
    }
  }
  if(isDemo(a)&&DEMO_BLOCKED.has(op))return json({ok:false,hata:'demo_readonly',mesaj:'Demo hesabında bu işlem kapalı.'},403);
  if(isDemo(a)&&op==='iletisimDurumu')return json({ok:true,eksik:false,donuk:false,uyari:false});
  if(isDemo(a)&&op==='memberStatus')return json({ok:true,emailVerified:true,email:'',hasPlacement:true,teacherLinked:false,demo:true});

  if(op==='activeTime')return json({ok:true,retired:true,seconds:0,stars:0,baseChest:0,chestCount:0,claimed:[],gold:0});

  if(op==='purchaseStatus'){
    if(!a)return json({ok:false,mesaj:'Giriş yapmalısın.'},401);
    const owner=a.student_id||a.teacher_id,role=a.role;
    const {data,error}=await supabase.from('dm_entitlements').select('product_key,valid_until,provider').eq('account_id',owner).eq('account_role',role).eq('state','active').or('valid_until.is.null,valid_until.gt.'+new Date().toISOString());
    if(error)return json({ok:false,mesaj:'Satın alma hakları alınamadı.'},503);
    return json({ok:true,entitlements:data||[],checkoutEnabled:false});
  }
  const explorationResponse=await routeExplorationAPI(supabase,json,graduationCatalog,isDemo).handle(op,body,a,req.method);if(explorationResponse)return explorationResponse;
  const graduationResponse=await routeGraduationsAPI(supabase,json,graduationCatalog).handle(op,body,a,req.method);if(graduationResponse)return graduationResponse;
  const safetyResponse=await socialSafety.handle(op,body,a,req.method);if(safetyResponse)return safetyResponse;
  const safetyDeny=await socialSafety.guard(op,body,q,a);if(safetyDeny)return safetyDeny;
  if(['questionReport','questionReportList','questionReportStatus'].includes(op)){
    if(req.method!=='POST')return json({ok:false,mesaj:'POST gerekli.'},405);
    if(op==='questionReport'){
      if(a?.role!=='student'||!a.student_id||a.teacherProxy)return json({ok:false,mesaj:'Geçerli oturum gerekli.'},403);
      const denied=await rate('question-report',a.student_id,20,86400);if(denied)return denied;
      const snap=body.snapshot,allowed=['audio_missing','audio_wrong','image_wrong','image_missing','grading','translation','spelling','other'];
      const reasons=[...new Set(Array.isArray(body.reasons)?body.reasons.filter((x:any)=>allowed.includes(x)):[])];
      if(!snap||!['school','learning'].includes(snap.route)||!snap.task||JSON.stringify(snap).length>16000||!reasons.length)return json({ok:false,mesaj:'Bildirim geçersiz.'},400);
      const fingerprint=await sha256(JSON.stringify([snap.route,snap.chapter,snap.cursor,snap.task.kind,snap.task.prompt,snap.task.expected]));
      const {error}=await supabase.from('dm_question_reports').upsert({student_id:a.student_id,fingerprint,reasons,note:String(body.note||'').slice(0,500),snapshot:snap},{onConflict:'student_id,fingerprint',ignoreDuplicates:true});
      return json(error?{ok:false,mesaj:'Bildirim kaydedilemedi.'}:{ok:true},error?500:200);
    }
    if(a?.role!=='teacher'||a.yonetici!==true||a.ogretmenKullanici!=='teacher')return json({ok:false,mesaj:'Yönetici oturumu gerekli.'},403);
    if(op==='questionReportStatus'){
      if(!['pending','reviewing','resolved'].includes(body.status)||!/^[a-f0-9]{64}$/.test(String(body.fingerprint)))return json({ok:false,mesaj:'Geçersiz durum.'},400);
      const {error}=await supabase.from('dm_question_reports').update({status:body.status}).eq('fingerprint',body.fingerprint);
      return json({ok:!error},error?500:200);
    }
    const {data,error}=await supabase.from('dm_question_reports').select('id,fingerprint,reasons,note,snapshot,status,created_at,student_id').order('created_at',{ascending:false}).limit(500);
    return json(error?{ok:false,mesaj:'Raporlar okunamadı.'}:{ok:true,reports:data},error?500:200);
  }
  const adminMailResponse=await adminEmailAPI({db:supabase,json,welcome:onboarding.welcome,publicParticipant,queue:kuyrugaEkle,brevoKey:Deno.env.get('BREVO_API_KEY')}).handle(op,body,a,req.method);if(adminMailResponse)return adminMailResponse;
  const memberResponse=await memberToolsAPI({db:supabase,json,welcome:onboarding.welcome,hash:sha256,teacherScope:kapsamda}).handle(op,body,q,a,req.method);if(memberResponse)return memberResponse;
  if(op==='iletisimDurumu' && !a)return json({ok:false,hata:'oturum',mesaj:'Öğrenci oturumu gerekli.'},401);
  if(op==='iletisimDurumu' && a.role!=='student')return json({ok:true,uygulanmaz:true,eksik:false,donuk:false,uyari:false});
  const contactDeny=isDemo(a)||a?.teacher_portal_access_id?null:await contacts.guard(op,a);if(contactDeny)return contactDeny;
  const announcementResponse=await announcements.handle(op,body,a,req.method);if(announcementResponse)return announcementResponse;
  const myWorldResult=await myWorld.handle(op,body,q,a);if(myWorldResult)return myWorldResult;
  const managementResult=await studentManagement.handle(op,body,q,a,req.method);if(managementResult)return managementResult;
  const soloResponse=await soloLevelsAPI(supabase,json).handle(op,body,a,req.method);if(soloResponse)return soloResponse;
  const verifiedResponse=await verifiedGames.handle(op,body,a,req.method);if(verifiedResponse)return verifiedResponse;
  const progressionDeny=await progression.guard(op,body,q,a);if(progressionDeny)return progressionDeny;
  const progressionResult=await progression.handle(op,body,q,a);
  /* [Kota 29 Eki 2026] Ödül cevabına ek bilgiler: kaç cevabın kaydedildiği ve (parkurda) sıradaki durağın hazır oturumu.
     Böylece öğrenci sıradaki durağa geçince ayrı başlatma isteği gerekmez. */
  if(progressionResult&&op==='seviyeOyunOdulu'&&(Number.isInteger(body?.__answersAck)||body?.nextStart)){
   try{
    const d=await progressionResult.clone().json(),extra:any={};
    if(Number.isInteger(body.__answersAck)){
     extra.answersAck=body.__answersAck;
     if(Number.isFinite(body.__answerEnergy?.energy))extra.answerEnergy=body.__answerEnergy;
    }
    const n=body.nextStart;
    if(d?.ok&&progressionResult.status===200&&n&&typeof n==='object'&&String(body.game)==='ba'&&n.game==='ba'&&n.schoolVersion===9&&n.runId!==body.runId){
     try{const started=await verifiedGames.handle('verifiedGameStart',{runId:n.runId,game:'ba',classNo:n.classNo,units:n.units,stopNo:n.stopNo,schoolVersion:9},a,'POST');const sd=await started?.json();if(started?.status===200&&sd?.ok)extra.nextStart={...sd,runId:n.runId,stopNo:Number(n.stopNo)};}catch{}
    }
    return json({...d,...extra},progressionResult.status);
   }catch{}
  }
  if(progressionResult)return progressionResult;
  const storyResult=await story.handle(op,body,a,req.method);if(storyResult)return storyResult;
  const topicResult=await topicGames.handle(op,body,q,a,req.method);if(topicResult)return topicResult;
  const breakResult=await breakGames.handle(op,body,q,a,req.method);if(breakResult)return breakResult;
  const wheelResult=await wordWheel.handle(op,body,q,a,req.method);if(wheelResult)return wheelResult;
  const papiResult=await papiCards.handle(op,body,q,a,req.method);if(papiResult)return papiResult;
  const releaseResult=await release.handle(op,body,q,a);if(releaseResult)return releaseResult;
  const releaseDeny=await release.guard(op,body,q,a);if(releaseDeny)return releaseDeny;
  /* [v4.0] Bu istekte öğrenci aramaları öğretmenin kapsamıyla sınırlı (yönetici herkesi görür) */
  const studentByName = async (n: string) => { const s = await studentByNameGenel(n, op === "giris"); const demoOwner=s?.id===DEMO_ID&&(op==='giris'||a?.student_id===DEMO_ID);return (publicParticipant(s)||demoOwner)&&(!isClassroomGuest(s)||a?.teacher_portal_access_id&&a?.student_id===s?.id)&&kapsamda(a,s)?s:null; };
  const ogrFiltre = (sorgu: any) => yoneticiOlmayan(a) ? sorgu.eq("teacher_id", a.teacher_id) : sorgu;
  if (!op) return rootData(a,String(val(body,q,"profileDelta"))==="1",String(val(body,q,"version")));

  // [v4.5] KİŞİSEL BİLGİLER: öğrenci kendi bilgilerini görür ve günceller.
  if (["teacherChangeStatus", "teacherChangeRequest", "teacherChangeCancel",
       "teacherChangeInbox", "teacherChangeDecide"].includes(op)) {
    const teacherOp = op === "teacherChangeInbox" || op === "teacherChangeDecide";
    const actor = teacherOp ? a?.teacher_id : a?.student_id;
    const role = teacherOp ? "teacher" : "student";
    if (!actor || a.role !== role || proxy || a.session_scope === "smartboard" ||
        (!teacherOp && (a.teacher_portal_access_id || isDemo(a)))) {
      return json({ ok: false, mesaj: "Bu işlem için kendi hesabınla giriş yap." }, 403);
    }
    if (op === "teacherChangeStatus") {
      const result = await supabase.from("dm_teacher_change_requests")
        .select("id,status,teacher:teachers!target_teacher_id(full_name,username)")
        .eq("student_id", actor).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (result.error) throw result.error;
      const row = result.data;
      const teacher = row?.teacher as any;
      return json({ ok: true, request: row ? {
        id: row.id, status: row.status, teacher: teacher?.full_name || teacher?.username
      } : null });
    }
    if (op === "teacherChangeInbox") {
      const result = await supabase.from("dm_teacher_change_requests")
        .select("id,student:students!student_id(username,full_name)")
        .eq("target_teacher_id", actor).eq("status", "pending").order("created_at").limit(100);
      if (result.error) throw result.error;
      return json({ ok: true, requests: result.data });
    }
    if (req.method !== "POST") return json({ ok: false, mesaj: "POST gerekli." }, 405);
    if (op === "teacherChangeRequest") {
      const code = String(body.code || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{1,10}$/.test(code)) return json({ ok: false, mesaj: "Öğretmen kodunu kontrol et." }, 400);
      const denied = await rate("teacher-change", actor, 8, 900);
      if (denied) return denied;
      const { data, error } = await supabase.rpc("dm_request_teacher_change", { p_student: actor, p_code: code });
      if (error) throw error;
      if (data === "pending") return json({ ok: true });
      const message = data === "same_teacher" ? "Zaten bu öğretmene bağlısınız."
        : data === "class_mismatch" ? "Bu davet kodu farklı bir sınıf seviyesine ait. Sınıf bilgini veya davet kodunu kontrol et."
        : data === "invalid_code" ? "Öğretmen kodu bulunamadı." : "Öğretmen değişikliği şu anda yapılamıyor.";
      return json({ ok: false, alreadyLinked: data === "same_teacher", mesaj: message }, 400);
    }
    const decision = teacherOp ? body.decision : "cancelled";
    const id = String(body.id || "");
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ||
        (teacherOp && !["approved", "rejected"].includes(decision))) {
      return json({ ok: false, mesaj: "İstek veya karar geçersiz." }, 400);
    }
    const { data, error } = await supabase.rpc("dm_decide_teacher_change", {
      p_request: id, p_actor: actor, p_decision: decision
    });
    if (error) throw error;
    if (data !== decision) return json({ ok: false, mesaj: "İstek artık sonuçlandırılamıyor." }, 409);
    return json({ ok: true });
  }

  // Kullanıcı adı değişmez. Telefon ve e-posta silinemez, değiştirmek için mevcut şifre gerekir.
  if (op === "kisiselBilgilerim" || op === "kisiselBilgiGuncelle") {
    if (!a || a.role !== "student" || !a.student_id) return json({ ok: false, hata: "oturum", mesaj: "Önce giriş yapmalısın." }, 401);
    const ALANLAR = "id,username,full_name,phone,email,class_no,branch,school,teacher_id";
    const { data: s } = await supabase.from("students").select(ALANLAR + ",password_hash").eq("id", a.student_id).maybeSingle();
    if (!s) return bulunamadi();
    const { data: gb } = await supabase.from("student_google_accounts").select("student_id").eq("student_id", s.id).limit(1);
    const googleBagli = !!(gb && gb.length);
    const profileRecord=await supabase.from("extra_data").select("value").eq("student_id",s.id).eq("key_name","learner_profile_v1").maybeSingle();
    if(profileRecord.error)throw profileRecord.error;
    let learnerProfile=profileRecord.data?.value||normalizeLearnerProfile(undefined,s.class_no);
    const teacherInfo = s.teacher_id ? (await supabase.from("teachers").select("full_name,display_name,username").eq("id",s.teacher_id).maybeSingle()).data : null;
    const bilgi = (x: any) => ({
      ok: true, kullaniciAdi: x.username, adSoyad: x.full_name || "", telefon: x.phone || "", email: x.email || "",
      sinif: x.class_no || "", sube: x.branch || "", okul: x.school || "", ogretmenBagli: !!x.teacher_id, ogretmenAdi: teacherInfo?.full_name || teacherInfo?.display_name || teacherInfo?.username || "", googleBagli, learnerProfile
    });
    if (op === "kisiselBilgilerim") return json(bilgi(s));

    if (req.method !== "POST") return json({ ok: false, mesaj: "POST gerekli." }, 405);
    if (await denemeSay("kisisel_guncelle", s.id, 60) >= 10) return json({ ok: false, mesaj: "Çok fazla değişiklik denemesi. Bir saat sonra tekrar dene." }, 429);
    const var_ = (k: string) => body[k] !== undefined && body[k] !== null;
    const hata = (mesaj: string) => json({ ok: false, mesaj }, 400);
    const patch: any = {}, degisen: string[] = [];
    if(var_("learnerProfile")){try{const next=normalizeLearnerProfile(body.learnerProfile,s.class_no);if(JSON.stringify(next)!==JSON.stringify(learnerProfile)){learnerProfile=next;degisen.push("öğrenme tercihleri");}}catch(e){return hata(e.message);}}

    if (var_("adSoyad")) {
      const v = String(body.adSoyad).trim().replace(/\s+/g, " ");
      if (v && !/^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû .'-]{3,60}$/.test(v)) return hata("Ad soyad sadece harflerden oluşmalı (3-60 karakter).");
      if ((v || null) !== (s.full_name || null)) { patch.full_name = v || null; degisen.push("ad soyad"); }
    }
    if (var_("okul")) {
      const v = temizMetin(body.okul, 120).replace(/\s+/g, " ");
      if (v && v.length < 3) return hata("Okul adı en az 3 karakter olmalı.");
      if ((v || null) !== (s.school || null)) { patch.school = v || null; degisen.push("okul"); }
    }
    const liseProfili = var_("learnerProfile") && learnerProfile.purpose === "school" && learnerProfile.educationStage === "high";
    if (body.sinif !== undefined || var_("sube") || liseProfili) {
      const sube = var_("sube") ? temizMetin(body.sube, 10).toLocaleUpperCase("tr") : String(s.branch || "");
      let selectedClass;try{selectedClass=learnerClass(learnerProfile,body.sinif!==undefined?body.sinif:s.class_no,{requireHighGrade:true});}catch(e){return hata(e.message);}
      if (!learnerProfile.version&&!sube) return hata("Şube boş bırakılamaz.");
      if (selectedClass !== s.class_no) { patch.class_no = selectedClass; degisen.push("sınıf"); }
      if (encName(sube) !== encName(s.branch)) { patch.branch = sube; degisen.push("şube"); }
    }
    // Öğretmen bağlantısı yalnız ayrı davet işlemleriyle yapılır; profil kaydetme kodu doğrulamaz.
    let telDegisti = false, mailDegisti = false;
    if (isDemo(a) && ((var_("email") && String(body.email).trim().toLowerCase() !== String(s.email || "").trim().toLowerCase()) || (var_("telefon") && String(body.telefon).replace(/\D/g, "") !== String(s.phone || "").replace(/\D/g, "")))) return hata("Demo hesabında e-posta ve telefon değiştirilemez.");
    if (var_("telefon")) {
      const ham = String(body.telefon).replace(/\D/g, "");
      const tel = /^5\d{9}$/.test(ham) ? "0" + ham : /^05\d{9}$/.test(ham) ? ham : /^905\d{9}$/.test(ham) ? "0" + ham.slice(2) : "";
      if (!tel && (ham||s.phone||!learnerProfile.version)) return hata("Geçerli bir cep telefonu yaz (05XX XXX XX XX). Kayıtlı telefonunu değiştirebilirsin.");
      if (tel !== String(s.phone || "").replace(/\D/g, "")) { patch.phone = tel; telDegisti = true; degisen.push("telefon"); }
    }
    if (var_("email")) {
      const e = String(body.email).trim();
      if (e.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e)) return hata("E-posta adresi silinemez. Geçerli bir e-posta adresi yaz.");
      if (e.toLowerCase() !== String(s.email || "").trim().toLowerCase()) { patch.email = e; mailDegisti = true; degisen.push("e-posta"); }
    }
    if (!degisen.length) return json({ ...bilgi(s), mesaj: "Değişiklik yok." });
    await denemeYaz("kisisel_guncelle", s.id);

    /* Telefon ve e-posta şifre sıfırlamada kullanılıyor; değiştirmek için şifre şart */
    if ((telDegisti && Boolean(String(s.phone || "").trim())) || (mailDegisti && Boolean(String(s.email || "").trim()))) {
      const hedef = encName(s.username);
      if (await denemeSay("giris_hata", hedef, 15, true) >= 5) return json({ ok: false, mesaj: "Çok fazla hatalı şifre denemesi. 15 dakika sonra tekrar dene." }, 429);
      if (!(await verifyPassword(String(body.mevcutSifre || ""), s.password_hash))) {
        await denemeYaz("giris_hata", hedef);
        return json({ ok: false, sifreGerekli: true, mesaj: googleBagli
          ? "Şifre doğrulanamadı. Google ile kayıt olduysan bir şifren yok; öğretmeninden şifre belirlemesini iste."
          : "Telefon veya e-postayı değiştirmek için mevcut şifreni doğru yazmalısın." }, 403);
      }
    }

    patch.updated_at = new Date().toISOString();
    const up = await supabase.from("students").update(patch).eq("id", s.id).select(ALANLAR).single();
    if (up.error || !up.data) { console.error("kisiselBilgiGuncelle", up.error); return json({ ok: false, mesaj: "Kaydedilemedi. Biraz sonra tekrar dene." }, 500); }
    await saveLearnerProfile(supabase,s.id,learnerProfile);
    contacts.invalidate(s.id);
    await audit(a, "kisiselBilgiGuncelle", s.username, { alanlar: degisen });

    const eskiMail = String(s.email || "").trim(), yeniMail = String(up.data.email || "").trim();
    const zaman = trTarih(new Date().toISOString());
    if (mailDegisti && epostaGecerli(eskiMail)) await kuyrugaEkle({ student_id: s.id, to_email: eskiMail, kind: "kayit", subject: `Veli e-posta adresi değişti – ${s.username}`,
      html: mailKabugu("Güvenlik Bildirimi", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> hesabının veli e-posta adresi ${zaman} tarihinde değiştirildi. Bundan sonraki raporlar yeni adrese gönderilecek.</p><p>Bu değişikliği siz yapmadıysanız lütfen öğretmenle hemen iletişime geçin.</p>`) });
    if ((telDegisti || mailDegisti) && epostaGecerli(yeniMail)) await kuyrugaEkle({ student_id: s.id, to_email: yeniMail, kind: "kayit", subject: `Hesap bilgileri güncellendi – ${s.username}`,
      html: mailKabugu("Hesap Bilgileri", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> hesabında şu bilgiler ${zaman} tarihinde güncellendi: <b>${hk(degisen.join(", "))}</b>.</p><p>Bu değişikliği siz yapmadıysanız lütfen öğretmenle hemen iletişime geçin.</p>`) });
    if ((patch.class_no !== undefined || patch.branch !== undefined) && s.teacher_id) {
      for (const e of await sorumluEpostalar(up.data)) await kuyrugaEkle({ student_id: s.id, to_email: e, kind: "kayit", subject: `${s.username} sınıf bilgisini güncelledi`,
        html: mailKabugu("Sınıf Bilgisi", `<p><b>${hk(s.username)}</b> sınıf bilgisini <b>${hk(up.data.class_no)}. sınıf / ${hk(up.data.branch || "")} şubesi</b> olarak güncelledi. Ödevler artık bu sınıfa göre gösterilir.</p>`) });
    }
    return json({ ...bilgi(up.data), mesaj: "Bilgilerin kaydedildi." });
  }

  // [v4.8] EKONOMİ İŞLEMLERİ
  if (op === "ekonomi") {
    if (!a || a.role !== "student" || !a.student_id) return json({ ok: false, hata: "oturum", mesaj: "Önce giriş yapmalısın." }, 401);
    if (req.method !== "POST") return json({ ok: false, mesaj: "POST gerekli." }, 405);
    const sid = a.student_id, is = String(body.is || "");
    if (is === "jokerAl") return json({ok:false,mesaj:"Bu özellik kaldırıldı."},410);
    const hataVer = async (mesaj: string, kod = 400) => json({ ok: false, mesaj, ekonomi: ekonomiCevap((await yoOku(sid)).y) }, kod);
    if (is === "enerjiPaketDurumu") {
      const { count, error } = await supabase.from("dm_energy_shop_purchases")
        .select("student_id", { count: "exact", head: true }).eq("student_id", sid)
        .gte("created_at", trBugun() + "T00:00:00+03:00");
      if (error || count === null) return json({ ok: false }, 503);
      const kalan = Math.max(0, 3 - count);
      return json({ ok: true, kalan, mesaj: kalan === 0
        ? "Bugünkü 3 enerji paketi alma hakkını kullandın. Yeni alım hakkın Türkiye saatiyle gece 00.00’da yenilenir."
        : "" });
    }
    if (is === "parkurAdim") {
      const run = String(body.runId || ""), step = Number(body.soru);
      const needsVerified=await verifiedGames.required();
      if(needsVerified&&body.dogru!==null&&body.dogru!==undefined)return hataVer('Cevaplar doğrulanan soru oturumundan kaydedilir.',409);
      const verified=await supabase.from('dm_verified_runs').select('game').eq('student_id',sid).eq('run_id',run).maybeSingle();
      if(needsVerified&&(verified.error||verified.data?.game!=='ba'))return hataVer('Doğrulanmış parkur oturumu gerekli.',409);
      const correct=body.dogru===null||body.dogru===undefined?null:body.dogru===true;
      if (!/^[a-zA-Z0-9_-]{16,100}$/.test(run) || !Number.isInteger(step) || step<1 || step>12) return hataVer("Geçersiz soru isteği.");
      const {data,error} = await supabase.rpc("dm_parkur_question_step",{actor:sid,run_key:run,step_no:step,passed:correct});
      if(error)return hataVer(error.message,409);
      return json({ok:true, ...data, enerjiKalan:data.energy, enerjiMax:data.max, eklenen:data.gain||0});
    }
    if (is === "durum") return json({ ok: true, ekonomi: ekonomiCevap((await yoOku(sid)).y) });
    if (is === "altinKazan") {
      // Compatibility endpoint: caller-supplied amounts no longer credit gold.
      // Game/lesson rewards already have their own server transactions. Only
      // the existing daily +5 may be claimed here against stored daily XP.
      const day=trBugun();
      const r=await ekonomiGuncelle(sid,(y:any)=>{
        const gain=dailyGoalCredit(y,day);
        if(gain){y.altin=Math.max(0,Math.floor(num(y.altin)))+gain;y.hedefOdul=day;}
        return {eklenen:gain};
      });
      if(r.hata)return hataVer(r.hata,503);
      return json({ok:true,eklenen:r.eklenen,ekonomi:ekonomiCevap(r.y)});
    }

    if (is === "odulTalep") {
      // Small in-app rewards that used to be credited only on the device (and silently reverted on the next sync).
      // Amounts are bounded per reason, per call and per day; a repeated key never pays twice. Counters live in server-owned yo.odulGunluk.
      const KURAL:Record<string,[number,number,number]>={ // [xp per call, gold per call, max calls per day]
        sana_ozel_gunluk:[10,5,1], etkinlik:[10,2,10], video:[10,2,5], seviye_bonus:[50,5,1], kombo:[0,5,5],
        sohbet:[150,15,6], oyun_sonu:[150,15,20], duello:[20,0,10], lig:[50,25,4], enerji_altin:[0,25,4], ders_tekrar:[100,30,10], genel:[20,5,5]
      };
      const neden=Object.hasOwn(KURAL,String(body.neden||""))?String(body.neden):"genel";
      /* Uygulama bugün yalnız "genel" nedenini gönderiyor (sandık ve küçük ödüller). Diğer nedenler istemcinin
         beyanıyla ödül veriyordu ve sunucuda doğrulanamıyordu; oyun ve ders ödülleri kendi doğrulanmış
         işlemleriyle ödendiği için kapatıldı. "genel" de ancak bugün doğrulanmış bir öğrenme etkinliği varsa ödenir. */
      if(neden!=="genel")return json({ok:true,eklenen:0,xp:0,kapali:true,ekonomi:ekonomiCevap((await yoOku(sid)).y)});
      if(!await bugunOgrendiMi(sid))return json({ok:true,eklenen:0,xp:0,etkinlikYok:true,ekonomi:ekonomiCevap((await yoOku(sid)).y)});
      const [xpTavan,altinTavan,gunTavan]=KURAL[neden];
      const istenenXp=Math.max(0,Math.min(xpTavan,Math.floor(num(body.xp)))),istenenAltin=Math.max(0,Math.min(altinTavan,Math.floor(num(body.altin))));
      const anahtar=temizMetin(String(body.anahtar||""),80);
      if(!istenenXp&&!istenenAltin)return json({ok:true,eklenen:0,xp:0,ekonomi:ekonomiCevap((await yoOku(sid)).y)});
      const gun=trBugun();
      const r=await ekonomiGuncelle(sid,(y:any)=>{
        const kayit=y.odulGunluk&&y.odulGunluk.tarih===gun?y.odulGunluk:{tarih:gun,sayac:{},anahtarlar:[]};
        const tekil=anahtar?neden+":"+anahtar:"";
        if(tekil&&kayit.anahtarlar.includes(tekil))return {eklenen:0,xp:0,tekrar:true};
        const n=Math.max(0,Math.floor(num(kayit.sayac[neden])));
        if(n>=gunTavan)return {eklenen:0,xp:0,sinir:true};
        const ver=Math.max(Date.now(),Math.floor(num(y.guncelleme))+1);
        y.altin=Math.max(0,Math.floor(num(y.altin)))+istenenAltin;
        y.totalXp=Math.max(0,num(y.totalXp))+istenenXp;
        y.xpGun=y.xpGun&&y.xpGun.tarih===gun?{...y.xpGun,xp:Math.max(0,num(y.xpGun.xp))+istenenXp}:{tarih:gun,xp:istenenXp};
        kayit.sayac={...kayit.sayac,[neden]:n+1};if(tekil)kayit.anahtarlar=[...kayit.anahtarlar.slice(-199),tekil];
        y.odulGunluk=kayit;y.guncelleme=ver;y.dmRewardVersion=ver;y.dmProgressProtocol=1;
        return {eklenen:istenenAltin,xp:istenenXp};
      });
      if(r.hata)return hataVer(r.hata,503);
      return json({ok:true,eklenen:r.eklenen||0,xp:r.xp||0,tekrar:!!r.tekrar,sinir:!!r.sinir,yo:r.y,ekonomi:ekonomiCevap(r.y)});
    }
    if (is === "gunlukGorevOdul" || is === "haftalikGorevOdul") {
      // Günün / haftanın 3 görevi: sunucu kayıtlarından doğrulanır, dönem başına bir kez altın + XP verilir.
      const haftalik=is==="haftalikGorevOdul";
      const odul=haftalik?{altin:100,xp:120}:{altin:30,xp:70};
      const {data:m,error:me}=await supabase.rpc("dm_mission_summary",{actor:sid});
      if(me)return hataVer("Görevler şu anda okunamadı, tekrar dene.",503);
      const g=(haftalik?m?.weekly:m?.daily)||{};
      const tamam=haftalik?(num(g.route)>=10&&num(g.game)>=20&&num(g.days)>=5):(num(g.route)>=1&&num(g.game)>=1&&num(g.review)>=3);
      if(!tamam)return hataVer(haftalik?"Önce haftanın 3 görevini tamamla.":"Önce günün 3 görevini tamamla.",409);
      const gun=trBugun();
      const pazartesi=(()=>{const d=new Date(gun+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);})();
      const anahtar=(haftalik?"mission_weekly_claim:"+pazartesi:"mission_daily_claim:"+gun),simdi=new Date().toISOString();
      const claim=await supabase.from("extra_data").upsert({student_id:sid,key_name:anahtar,value:{at:simdi,...odul},updated_at:simdi},{onConflict:"student_id,key_name",ignoreDuplicates:true}).select("student_id");
      if(claim.error)return hataVer("Ödül şu anda kaydedilemedi, tekrar dene.",503);
      if(!claim.data?.length){const y=(await yoOku(sid)).y||{};return json({ok:true,eklenen:0,xp:0,alindi:true,ekonomi:ekonomiCevap(y)});}
      const r=await ekonomiGuncelle(sid,(y:any)=>{
        // XP is server-owned state (totalXp, xpGun); write it here like dm_lesson_fair_award does.
        const ver=Math.max(Date.now(),Math.floor(num(y.guncelleme))+1);
        y.altin=Math.max(0,Math.floor(num(y.altin)))+odul.altin;
        y.totalXp=Math.max(0,num(y.totalXp))+odul.xp;
        y.xpGun=y.xpGun&&y.xpGun.tarih===gun?{...y.xpGun,xp:Math.max(0,num(y.xpGun.xp))+odul.xp}:{tarih:gun,xp:odul.xp};
        y.guncelleme=ver;y.dmRewardVersion=ver;y.dmProgressProtocol=1;
        return {eklenen:odul.altin,xp:odul.xp};
      });
      if(r.hata){await supabase.from("extra_data").delete().eq("student_id",sid).eq("key_name",anahtar);return hataVer(r.hata,503);}
      return json({ok:true,eklenen:odul.altin,xp:odul.xp,alindi:true,yo:r.y,ekonomi:ekonomiCevap(r.y)});
    }

    if (await denemeSay("ekonomi_alim", String(sid), 1) >= 20) return hataVer("Çok hızlı işlem yapıyorsun, biraz bekle.", 429);
    await denemeYaz("ekonomi_alim", String(sid));
    let r: any;
    if (is === "dondurucuAl") {
      r = await ekonomiGuncelle(sid, (y: any) => {
        const d = Math.max(0, Math.floor(num(y.dondurucu))), al = Math.max(0, Math.floor(num(y.altin)));
        if (d >= DONDURUCU_MAX) return { hata: `En fazla ${DONDURUCU_MAX} dondurucu taşıyabilirsin.` };
        if (al < DONDURUCU_FIYAT) return { hata: `${DONDURUCU_FIYAT - al} altın daha lazım 🪙` };
        y.altin = al - DONDURUCU_FIYAT; y.dondurucu = d + 1; return { fiyat: DONDURUCU_FIYAT };
      });
    } else if (is === "enerjiPaketAl") {
      const amount = Number(body.miktar);
      const key = String(body.islemKimligi || "");
      if (![5,10,15].includes(amount) || !/^[a-zA-Z0-9_-]{12,100}$/.test(key))
        return hataVer("Geçersiz paket veya işlem kimliği.");
      const { data: bought, error } = await supabase.rpc("dm_energy_shop_buy", { actor: sid, request_key: key, pack_amount: amount });
      if (error) return hataVer(error.message, 400);
      const { y } = await yoOku(sid);
      return json({ ok:true, duplicate:!!bought.duplicate, eklenen:bought.added, enerjiKalan:bought.energy, altin:bought.gold, fiyat:bought.price, ekonomi:ekonomiCevap(y) });
    } else if (is === "enerjiAl") {
      /* Eski paket yolu (5 enerji 15 altın, tam dolum 60 altın) uygulamada artık kullanılmıyor;
         açık kalınca API'yi doğrudan çağıran biri mağaza fiyatlarını (100/130/180) atlayabiliyordu. */
      return hataVer("Enerji paketleri yenilendi. Mağazadan paket seç.", 410);
      let { data: st } = await supabase.from("students").select("*").eq("id", sid).maybeSingle();
      if (!st) return bulunamadi();
      st = await enerjiYenile(st);
      const max = energyCapacity(st), once = Number(st.energy || 0);
      if (once >= max) return hataVer("Enerjin zaten dolu!");
      const { count } = await supabase.from("energy_transactions").select("id", { count: "exact", head: true }).eq("student_id", sid).eq("reason", "satin").gte("created_at", bugunBasi());
      if ((count || 0) >= ENERJI_SATIN_GUNLUK) return hataVer(`Bugün en fazla ${ENERJI_SATIN_GUNLUK} kez enerji alabilirsin. Yarın yine gel!`);
      const tam = bool(body.tam), miktar = tam ? max - once : Math.min(ENERJI_PAKET_KUCUK.miktar, max - once), fiyat = tam ? ENERJI_PAKET_TAM_FIYAT : ENERJI_PAKET_KUCUK.fiyat;
      r = await ekonomiGuncelle(sid, (y: any) => {
        const al = Math.max(0, Math.floor(num(y.altin)));
        if (al < fiyat) return { hata: `Bunun için ${fiyat - al} altın daha lazım 🪙` };
        y.altin = al - fiyat; return { fiyat };
      });
      if (r.hata) return json({ ok: false, mesaj: r.hata, ekonomi: ekonomiCevap(r.y) }, 400);
      const next = Math.min(max, once + miktar);
      const patch: any = { energy: next, updated_at: new Date().toISOString() };
      if (next >= max) patch.energy_updated_at = new Date().toISOString();
      const up = await supabase.from("students").update(patch).eq("id", sid).eq("energy", once).select("id");
      if (up.error || !up.data?.length) {
        const iade = await ekonomiGuncelle(sid, (y: any) => { y.altin = Math.max(0, Math.floor(num(y.altin))) + fiyat; return {}; });
        return json({ ok: false, mesaj: "Enerji başka bir işlemde değişti. Altının iade edildi, tekrar dene.", ekonomi: ekonomiCevap(iade.y) }, 409);
      }
      await supabase.from("energy_transactions").insert({ student_id: sid, change_amount: next - once, balance_after: next, reason: "satin" });
      await audit(a, "ekonomi", "enerjiAl", { fiyat, eklenen: next - once });
      st.energy = next; if (patch.energy_updated_at) st.energy_updated_at = patch.energy_updated_at;
      return json({ ok: true, eklenen: next - once, enerjiKalan: next, enerjiMax: max, ...dolumBilgi(st), ekonomi: ekonomiCevap(r.y) });
    } else return hataVer("Bilinmeyen işlem.");
    if (r.hata) return json({ ok: false, mesaj: r.hata, ekonomi: ekonomiCevap(r.y) }, 400);
    await audit(a, "ekonomi", is, { fiyat: r.fiyat, id: body.id || body.ad || "" });
    return json({ ok: true, ekonomi: ekonomiCevap(r.y) });
  }

  // =================================================================
  // [v3] ESKİ ARAYÜZLE UYUMLU CEVAPLAR
  // =================================================================
  const OYUN_ADI: Record<string, string> = { kelime: "Kelime Laboratuvarı", bosluk: "Eksik Harf", jeopardy: "Risk Balonları", hafiza: "Hafıza Sandığı", yagmur: "Hız Fırtınası", asmaca: "Harf Avı", kelimebul: "Şifre Kırıcı", konusma: "Konuşma", cekilis: "Çekiliş", eslestirme: "Eş Bul", tren: "Kelime Treni", harfbahcesi: "Harf Bahçesi" };
  const SOSYAL = new Set(["takip", "begeni", "tebrik", "like", "congrats"]);
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const metinVer = (v: any) => v == null ? "" : typeof v === "string" ? v : JSON.stringify(v);

  if (op === "ekVeriGetir") {
    const name = String(val(body, q, "ogrenci")), key = String(val(body, q, "anahtar")); const deny = await requireStudent(a, name); if (deny) return deny;
    /* [v4.2] Öğretmenin kendi oyun verisi (altın, XP, karakter): teachers.game_data — öğrenci havuzuna karışmaz */
    if (a?.role === "teacher" && encName(name) === "teacher" && key === "yo") {
      const { data: t } = await supabase.from("teachers").select("game_data,game_data_at").eq("id", a.teacher_id).maybeSingle();
      return json(t && t.game_data ? { deger: metinVer(t.game_data), guncelleme: t.game_data_at } : null);
    }
    const s = await hedefOgrenci(a, name); if (!s) return json(null);
    let { data } = await supabase.from("extra_data").select("value,updated_at").eq("student_id", s.id).eq("key_name", key).maybeSingle();
    if (key === "yo") {
      const {data:goal}=await supabase.from("extra_data").select("value").eq("student_id",s.id).eq("key_name","weekly_target").maybeSingle();
      if(goal?.value?.h) {
        let state:any=data?.value||{};if(typeof state==="string"){try{state=JSON.parse(state);}catch{state={};}}
        if(!state.haftaHedef || goal.value.h>=state.haftaHedef.h) state={...state,haftaHedef:goal.value};
        data={value:state,updated_at:data?.updated_at||null};
      }
    }
    // Only the authenticated student\'s introduction request receives its registration date.
    if (key === "yo" && String(val(body, q, "tanitim")) === "1") return json({ deger: data ? metinVer(data.value) : null, guncelleme: data?.updated_at || null, kayitTarihi: s.created_at || null });
    return json(data ? { deger: metinVer(data.value), guncelleme: data.updated_at } : null);
  }
  if (op === "ekVeriTumu") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const key = String(val(body, q, "anahtar") || "yo");
    const [{ data: ev }, { data: st }] = await Promise.all([supabase.from("extra_data").select("student_id,value").eq("key_name", key), ogrFiltre(memberStudents(supabase.from("students").select("id,username")))]);
    const ad = new Map((st || []).map((x: any) => [x.id, x.username]));
    return json((ev || []).filter((x: any) => ad.has(x.student_id)).map((x: any) => ({ ogrenci: ad.get(x.student_id), anahtar: key, deger: metinVer(x.value) })));
  }
  if (op === "vitrinRozetSec") return json({ok:false,mesaj:"Vitrin özelliği kaldırıldı."},410);
  if (op === "sosyalOgrencilerGetir") {
    const deny = await requireStudent(a, ""); if (deny) return deny;
    const [{ data: st }, { data: yo }] = await Promise.all([
      memberStudents(supabase.from("students").select("id,username,class_no,points,xp,gold,streak,profile,teacher_id")).eq("status", "approved").is("frozen_at", null).neq("id",DEMO_ID).order("username"),
      supabase.from("extra_data").select("student_id,totalXp:value->totalXp,karakter:value->karakter,takili:value->takili,seviye:value->seviye,lig:value->lig,profilKrk:value->profilKrk").eq("key_name", "yo")
    ]);
    /* [v4.6] Öğretmen değerlendirmeleri ve ders puanı sadece öğrencinin kendisine ve kendi öğretmenine gider */
    const gorebilir = (s: any) => (a.role === "student" && s.id === a.student_id) || (a.role === "teacher" && kapsamda(a, s));
    const ozelIds = (st || []).filter(gorebilir).map((s: any) => s.id);
    const { data: sc } = ozelIds.length
      ? await supabase.from("teacher_reports").select("student_id,report_date,reading_score,writing_score,vocabulary_score,speaking_score,grammar_score,genel_score,exam_score").in("student_id", ozelIds).order("report_date")
      : { data: [] as any[] };
    const ym = new Map((yo || []).map((x: any) => [x.student_id, x]));
    const rm = new Map<string, any[]>(); for (const r of sc || []) { if (!rm.has(r.student_id)) rm.set(r.student_id, []); rm.get(r.student_id)!.push(raporSatiri(r)); }
    return json((await socialSafety.filterStudents(st||[],a.student_id)).filter(publicParticipant).filter((s: any) => encName(s.username) !== "teacher").map((s: any) => {
      const p = (s.profile && typeof s.profile === "object") ? s.profile : {}, y: any = ym.get(s.id) || {}, r = rm.get(s.id) || [];
      const ozel = gorebilir(s), dersPuani = ozel ? (Number(s.points || 0) > 0 ? Number(s.points) : ortala(r, "genel")) : 0;
      return {
        id: s.id, ogrenci: s.username, sinif: s.class_no || "", Sinif: s.class_no || "", durum: "approved",
        genelPuan: dersPuani, genelOrtalama: dersPuani, puan: ozel ? Number(s.points || 0) : 0, xp: Number(s.xp || 0), altin: Number(s.gold || 0), streak: Number(s.streak || 0),
        totalXp: Number(y.totalXp || 0), lig: y.lig || p.lig || { hafta: "", xp: 0 }, karakter: y.karakter || null, takili: y.takili || null, seviye: y.seviye || null, profilKrk: y.profilKrk || "",
        gelisimSerisi: r.map((x: any) => ({ tarih: x.tarih, genel: x.genel })), denemeSerisi: r.filter((x: any) => x.deneme > 0).map((x: any) => ({ tarih: x.tarih, deneme: x.deneme })),
        okumaOrt: ortala(r, "okuma"), yazmaOrt: ortala(r, "yazma"), vocabOrt: ortala(r, "vocabulary"), konusmaOrt: ortala(r, "konusma"), grammarOrt: ortala(r, "grammar")
      };
    }));
  }
  if (op === "raporVeriGetir") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const s = await studentByName(String(val(body, q, "ogrenci"))); if (!s) return json({});
    const bas = String(val(body, q, "baslangic") || ""), bit = String(val(body, q, "bitis") || "");
    let rq = supabase.from("teacher_reports").select("*").eq("student_id", s.id).order("report_date");
    let gq = supabase.from("game_scores").select("game_key,score,correct_count,wrong_count").eq("student_id", s.id);
    if (bas) { rq = rq.gte("report_date", bas); gq = gq.gte("played_on", bas); }
    if (bit) { rq = rq.lte("report_date", bit); gq = gq.lte("played_on", bit); }
    const [{ data: rr }, { data: gg }] = await Promise.all([rq, gq]);
    const l = (rr || []).map(raporSatiri), g = gg || [];
    const oz = (f: (x: any) => boolean) => { const x = g.filter(f); return { oyunSayisi: x.length, dogru: x.reduce((t: number, y: any) => t + Number(y.correct_count || 0), 0), yanlis: x.reduce((t: number, y: any) => t + Number(y.wrong_count || 0), 0), puan: x.reduce((t: number, y: any) => t + Number(y.score || 0), 0) }; };
    const den = l.filter((x: any) => x.deneme > 0);
    return json({
      ogrenci: s.username, raporlar: l, kayitSayisi: l.length, dersSayisiAralikta: l.length,
      ortalamalar: { genel: ortala(l, "genel"), okuma: ortala(l, "okuma"), yazma: ortala(l, "yazma"), vocabulary: ortala(l, "vocabulary"), konusma: ortala(l, "konusma"), grammar: ortala(l, "grammar") },
      gelisimSerisi: l.map((x: any) => ({ tarih: x.tarih, genel: x.genel })), denemeSerisi: den.map((x: any) => ({ tarih: x.tarih, deneme: x.deneme })),
      sonDenemeAralikta: den.length ? den[den.length - 1].deneme : 0,
      oyunOzet: { klasik: oz(x => !["jeopardy", "cekilis"].includes(x.game_key)), jeopardy: oz(x => x.game_key === "jeopardy"), cekilis: oz(x => x.game_key === "cekilis") },
      kitapBilgi: (s.profile || {}).kitapBilgi || {}
    });
  }
  if (op === "rubrikKaydet") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const ogrAdi = String(val(body, q, "ogrenci"));
    const s = await studentByName(ogrAdi); if (!s) return json({ status: "error", message: "Öğrenci bulunamadı: " + ogrAdi });
    const tarih = gunStr(val(body, q, "tarih")) || new Date().toISOString().slice(0, 10), sonraki = gunStr(val(body, q, "sonrakitarih"));
    const sk = ["okuma", "yazma", "vocab", "konusma", "grammar"].map(k => num(val(body, q, k)));
    const deneme = num(val(body, q, "sondeneme"));
    const satir: any = {
      student_id: s.id, teacher_id: a.teacher_id || null, report_date: tarih, next_report_date: sonraki || null,
      book_name: String(val(body, q, "kitapadi") || "").trim() || null, page_no: num(val(body, q, "sayfa")), target: num(val(body, q, "hedef"), 40), read_count: num(val(body, q, "okunansayisi")),
      last_attempt: deneme > 0, exam_score: deneme,
      reading_score: sk[0], writing_score: sk[1], vocabulary_score: sk[2], speaking_score: sk[3], grammar_score: sk[4], genel_score: Math.round(sk.reduce((x, y) => x + y, 0) / 5),
      homework_feedback: String(val(body, q, "odevdonut") || "") || null, next_homework: String(val(body, q, "sonrakiodev") || "") || null
    };
    const { data: eski } = await supabase.from("teacher_reports").select("id").eq("student_id", s.id).eq("report_date", tarih).limit(1);
    const yaz = (x: any) => eski && eski.length ? supabase.from("teacher_reports").update(x).eq("id", eski[0].id) : supabase.from("teacher_reports").insert(x);
    let sonuc = await yaz(satir), uyari = "";
    /* Tabloda olmayan bir sütun varsa onu çıkarıp tekrar dene; zorunlu alanlara dokunma */
    const eksikler: string[] = [];
    for (let i = 0; i < 12 && sonuc.error; i++) {
      const m = String(sonuc.error.message || "").match(/'([a-z_]+)' column|column "?([a-z_]+)"? (?:of relation|does not exist)/i);
      const sutun = m && (m[1] || m[2]);
      if (!sutun || !(sutun in satir) || ["student_id", "report_date"].includes(sutun)) break;
      eksikler.push(sutun); delete satir[sutun];
      sonuc = await yaz(satir);
    }
    if (eksikler.length) uyari = "Eksik sütunlar atlandı (" + eksikler.join(", ") + "), 02-rubrik-sutunlari.sql çalıştırılmalı.";
    if (sonuc.error) { console.error("rubrikKaydet", sonuc.error); return json({ status: "error", message: "Kaydedilemedi: " + sonuc.error.message }, 500); }
    const p = (s.profile && typeof s.profile === "object") ? { ...s.profile } : {};
    if (satir.book_name) p.kitapBilgi = { kitapAdi: satir.book_name, sayfa: satir.page_no, hedef: satir.target || 40, okunanSayisi: satir.read_count || 1 };
    p.dersler = [{ tarih, durum: "yapildi" }, { tarih: sonraki, durum: "sonraki" }];
    if (deneme > 0) p.sonDeneme = deneme;
    await supabase.from("students").update({ profile: p }).eq("id", s.id);
    await audit(a, "rubrikKaydet", s.username, { tarih, guncelleme: !!(eski && eski.length) });
    /* Veli raporu: 2 dk sonra gönderilecek şekilde kuyruğa. Sayfanın uzun rapor metni gelirse (raporMail) onunla değiştirilir. */
    let mail = "eposta_yok";
    if (epostaGecerli(s.email)) {
      await supabase.from("mail_queue").delete().eq("student_id", s.id).eq("kind", "rapor").eq("report_date", tarih).is("sent_at", null);
      const ok = await kuyrugaEkle({ student_id: s.id, to_email: String(s.email).trim(), kind: "rapor", report_date: tarih, subject: `Diji-Medu İngilizce Gelişim Raporu – ${s.username}${eski && eski.length ? " (güncellendi)" : ""}`, html: rubrikMailHtml(s.username, satir), send_after: new Date(Date.now() + 120000).toISOString() });
      mail = ok ? "kuyrukta" : "kuyruk_hatasi";
    }
    return json({ status: "success", guncellendi: !!(eski && eski.length), uyari, mail, email: epostaGecerli(s.email) ? String(s.email).trim() : "" });
  }
  if (op === "bekleyenKayitlariGetir") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const { data } = await ogrFiltre(memberStudents(supabase.from("students").select("username,full_name,phone,class_no,branch,email,created_at,teacher_id")).eq("status", "pending").order("created_at"));
    return json({ liste: (data || []).map((x: any) => ({ ogrenciAdi: x.username, adSoyad: x.full_name || "", sinif: x.class_no || "", sube: x.branch || "", telefon: x.phone || "", email: x.email || "", tarih: x.created_at, bagimsiz: !x.teacher_id })) });
  }
  if (op === "duyurulariGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json(null);
    const [{ data }, { data: ok }] = await Promise.all([supabase.from("announcements").select("*").eq("active", true).order("created_at", { ascending: false }), supabase.from("announcement_reads").select("announcement_id").eq("student_id", s.id)]);
    const gordu = new Set((ok || []).map((x: any) => x.announcement_id));
    const Y = await yoneticiler();
    const d = (data || []).find((x: any) => !gordu.has(x.id) && announcementTargets(x,{role:"student",student:s},Y.ids));
    return json(d ? { id: d.id, baslik: d.title, mesaj: d.message, hedefTipi: d.target_type, gosterimSinir: d.display_limit || 0, tema: d.theme || "mavi", aktif: "evet", tarih: d.created_at, gorselLink: d.image_link || "" } : null);
  }
  if (op === "etkinlikTanimlariGetir" || op === "tumVideolariGetir") {
    /* [v5.0] Öğretmen paneli içindir: atanan öğrenci adları içerdiği için oturumsuz çağrılamaz; öğretmen sadece kendi öğrencilerini görür */
    const deny = await requireTeacher(a); if (deny) return deny;
    const video = op === "tumVideolariGetir";
    const [{ data }, { data: at }, { data: st }] = await Promise.all([
      video ? supabase.from("videos").select("*").eq("active", true).order("title") : supabase.from("activities").select("*").eq("active", true).order("display_name"),
      video ? supabase.from("student_videos").select("student_id,video_id") : supabase.from("student_activities").select("student_id,activity_id"),
      ogrFiltre(memberStudents(supabase.from("students").select("id,username")))
    ]);
    const ad = new Map((st || []).map((x: any) => [x.id, encName(x.username)])), atanan = new Map<string, string[]>();
    for (const r of at || []) { const k = video ? r.video_id : r.activity_id; if (!atanan.has(k)) atanan.set(k, []); if (ad.has(r.student_id)) atanan.get(k)!.push(String(ad.get(r.student_id))); }
    if (video) return json((data || []).map((v: any) => ({ satirIndex: v.external_row_index, baslik: v.title, kategori: v.category || "Genel", link: v.url, videoLink: v.url, aciklama: v.description || "", siraNo: v.content?.siraNo || 0, atananlar: atanan.get(v.id) || [] })));
    return json((data || []).map((x: any) => ({ ...(x.content || {}), kod: x.code, ad: x.display_name, etkinlikKodu: x.code, gorunenAd: x.display_name, kategori: x.category || "Genel", disLink: x.external_link || "", ogretmenYorumu: x.teacher_comment || "", siraNo: x.content?.siraNo || 0, satirIndex: x.content?._sourceRow || x.content?.siraNo, atananlar: atanan.get(x.id) || [] })));
  }
  if (op === "videolariGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json([]);
    const { data } = await supabase.from("student_videos").select("watched_at,assigned_at,videos(*)").eq("student_id", s.id);
    return json((data || []).filter((x: any) => x.videos).map((x: any) => ({ satirIndex: x.videos.external_row_index, baslik: x.videos.title, kategori: x.videos.category || "Genel", link: x.videos.url, videoLink: x.videos.url, aciklama: x.videos.description || "", siraNo: x.videos.content?.siraNo || 0, izlendiMi: !!x.watched_at, atandi: x.assigned_at || null })));
  }
  if (op === "okumaGecmisGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json([]);
    const { data } = await supabase.from("reading_results").select("*").eq("student_id", s.id).order("created_at", { ascending: true }).limit(100);
    return json((data || []).map((r: any) => ({ tarih: r.created_at, sinif: r.class_label || "", okunanKelime: r.words_read || 0, gecenSure: r.duration_seconds || 0, wpm: r.wpm || 0, metinBasligi: r.text_title || "" })));
  }
  if (op === "dersKonulariGetir") {
    const { data } = await supabase.from("lesson_topics").select("level,category,topic_name,sort_no").eq("active", true).order("sort_no");
    const tamam = new Set<string>(), basarisiz = new Set<string>(), bilmiyor = new Set<string>();
    if (a) {
      const s = await hedefOgrenci(a, String(val(body, q, "ogrenci")));
      if (s) { const { data: lp } = await supabase.from("lesson_progress").select("topic_name,test_success,knew_it").eq("student_id", s.id);
        for (const x of lp || []) { if (x.test_success === true) tamam.add(x.topic_name); else if (x.test_success === false) basarisiz.add(x.topic_name); if (x.knew_it === false) bilmiyor.add(x.topic_name); } }
    }
    return json((data || []).map((x: any) => ({ seviye: x.level, kategori: x.category, konuAdi: x.topic_name, siraNo: x.sort_no, durum: tamam.has(x.topic_name) ? "tamamlandi" : basarisiz.has(x.topic_name) ? "basarisiz" : "", bilmiyordum: bilmiyor.has(x.topic_name) })));
  }
  if (op === "dersKonuDetayGetir") {
    const level=String(val(body,q,"seviye")),category=String(val(body,q,"kategori")),topic=String(val(body,q,"konu"));
    return publicLesson(req,level,category,topic);
  }

  if (op === "dersBilmiyordumToggle") {
    const name = String(body.ogrenci || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const { data: v } = await supabase.from("lesson_progress").select("id").eq("student_id", s.id).eq("topic_name", body.konuAdi).eq("knew_it", false).limit(1);
    if (v && v.length) { await supabase.from("lesson_progress").delete().eq("id", v[0].id); return json({ status: "success", isaretli: false }); }
    await supabase.from("lesson_progress").insert({ student_id: s.id, level: body.seviye, category: body.kategori, topic_name: body.konuAdi, knew_it: false });
    return json({ status: "success", isaretli: true });
  }
  if (op === "akisTumu") {
    const deny = await requireStudent(a, ""); if (deny) return deny;
    const { data } = await supabase.from("feed_events").select("id,student_id,target_student_id,safety_hidden,event_type,payload,created_at,students!feed_events_student_id_fkey(username)").in("event_type",["rank_up","league_promotion","student_level_up","daily_complete","weekly_goal_complete","route_five_complete","school_graduation","weekly_result","duel_result","tebrik","begeni"]).order("created_at", { ascending: false }).limit(400);
    const b = new Map<string, number>(), tb = new Map<string, number>(), liste: any[] = [];
    for (const e of (await socialSafety.filterEvents(data||[],a.student_id)).filter(publicParticipant)) {
      const p = e.payload || {};
      if (SOSYAL.has(e.event_type)) { if (p.event_id) { const m = e.event_type === "tebrik" ? tb : b; m.set(p.event_id, (m.get(p.event_id) || 0) + 1); } continue; }
      const ad = (e as any).students?.username || p.student_name || ""; if (!ad || liste.length >= 150) continue;
      let ikon = p.icon || "✨", metin = p.message || "Yeni bir hareket yaptı";
      if (e.event_type === "game_score") metin = `${OYUN_ADI[p.game_key || p.game_name] || p.game_name || "Bir oyunda"} oyununda ${p.score ?? 0} puan kazandı`;
      else if (e.event_type === "duel_invite") metin = `${p.target_name || "birini"} ${OYUN_ADI[p.game_name] || p.game_name || ""} düellosuna çağırdı ⚔️`;
      else if (e.event_type === "level_complete") metin = `${p.mode_name || "Parkurda"} ${p.level ?? ""}. seviyeyi geçti`;
      liste.push({ k: e.id, t: Date.parse(e.created_at), ogr: ad, ad, event_type:e.event_type, tur:"arti", ikon, metin, g: false });
    }
    liste.forEach(x => { x.b = b.get(x.k) || 0; x.tb = tb.get(x.k) || 0; });
    return json(String(val(body,q,"delta"))==="1"?await transferDelta("feed",transferScope(a),String(val(body,q,"version")),liste):{liste});
  }
  // [Kas 2026] Medu Akış kaldırıldı: bildirim zilindeki "kazandıkların" listesi yalnız öğrencinin kendi
  // son 30 hareketini okur (tüm akışın 400 satırı yerine).
  if (op === "benimHareketlerim") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json({ liste: [] });
    const { data } = await supabase.from("feed_events").select("id,event_type,payload,created_at").eq("student_id", s.id).in("event_type",["rank_up","league_promotion","student_level_up","daily_complete","weekly_goal_complete","route_five_complete","school_graduation","weekly_result","duel_result"]).order("created_at", { ascending: false }).limit(30);
    const liste = (data || []).map((e: any) => { const p = e.payload || {}; return { k: e.id, t: Date.parse(e.created_at), ikon: p.icon || "✨", metin: p.message || "Yeni bir hareket yaptı" }; });
    return json({ liste });
  }
  if (op === "akisOlaylariGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json({ takip: [], begeni: [], tebrik: [] });
    const { data } = await supabase.from("feed_events").select("event_type,payload").eq("student_id", s.id).in("event_type", ["takip", "begeni", "tebrik"]).limit(1000);
    const out: any = { takip: [], begeni: [], tebrik: [] };
    for (const e of data || []) { const t = (e.payload || {}).target_name; if (t) out[e.event_type].push(t); }
    return json(out);
  }
  if (op === "akisOlayToggle") {
    const name = String(body.ogrenci || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const tur = String(body.tur || "").trim().toLowerCase(), hedef = String(body.hedef || "").trim().replace(/^akis-/, "");
    if (!["takip", "begeni", "tebrik"].includes(tur)) return json({ status: "error", aktif: false }, 400);
    let hedefId: string | null = null, payload: any, varSorgu: any = supabase.from("feed_events").select("id").eq("student_id", s.id).eq("event_type", tur);
    if (UUID.test(hedef)) {
      const { data: ev } = await supabase.from("feed_events").select("id,student_id").eq("id", hedef).maybeSingle();
      if (!ev || !publicParticipant(ev)) return json({ status: "error", aktif: false });
      hedefId = ev.student_id; payload = { event_id: ev.id, target_name: "akis-" + ev.id }; varSorgu = varSorgu.contains("payload", { event_id: ev.id });
    } else {
      const t = await studentByName(hedef); if (!t || !publicParticipant(t) || t.id === s.id) return json({ status: "error", aktif: false });
      hedefId = t.id; payload = { target_name: t.username }; varSorgu = varSorgu.eq("target_student_id", t.id).contains("payload", { target_name: t.username });
    }
    const { data: v } = await varSorgu.limit(1);
    if (v && v.length) { await supabase.from("feed_events").delete().eq("id", v[0].id); return json({ status: "success", aktif: false }); }
    await supabase.from("feed_events").insert({ student_id: s.id, event_type: tur, target_student_id: hedefId, payload });
    return json({ status: "success", aktif: true });
  }
  if (op === "duelloGonder") {
    const g = String(val(body, q, "gonderen")), al = String(val(body, q, "alici")); const deny = await requireStudent(a, g); if (deny) return deny;
    const gs = await hedefOgrenci(a, g), as = await studentByName(al); if (!gs || !as || !publicParticipant(as)) return json({ ok: false, mesaj: "Öğrenci bulunamadı." });
    if (gs.id === as.id) return json({ ok: false, mesaj: "Kendinle düello yapamazsın. 😄" });
    const { count } = await supabase.from("duels").select("id", { count: "exact", head: true }).eq("sender_student_id", gs.id).gte("created_at", bugunBasi());
    if ((count || 0) >= 3) return json({ ok: false, mesaj: "Bugün 3 düello gönderdin. Yarın yine gel! ⚔️" });
    const oyun = temizMetin(val(body, q, "oyun"), 40);
    await supabase.from("duels").insert({ sender_student_id: gs.id, receiver_student_id: as.id, sender_payload: { oyun } });
    await supabase.from("notifications").insert({ recipient_student_id: as.id, sender_student_id: gs.id, type: "duello", message: oyun });
    await supabase.from("feed_events").insert({ student_id: gs.id, target_student_id: as.id, event_type: "duel_invite", payload: { game_name: oyun, student_name: gs.username, target_name: as.username, icon: "⚔️" } });
    return json({ ok: true, status: "success" });
  }
  // [v3.4] KELİME TRENİ: cümle bankası + Ders Çalış örnekleri
  if (op === "cumleleriGetir") {
    const deny = await requireStudent(a, ""); if (deny) return deny;
    const sinif = num(val(body, q, "sinif"));
    const uniteler = String(val(body, q, "uniteler") || "").split(/[,;]/).map(x => num(x)).filter(x => x > 0);
    const bol = (v: any, ayrac: RegExp) => String(v || "").split(ayrac).map(x => x.trim()).filter(Boolean);
    const kelimeSay = (t: string) => t.replace(/[.,!?;:]/g, " ").trim().split(/\s+/).filter(Boolean).length;
    const uygun = (en: string, tr: string) => !!en && !!tr && kelimeSay(en) >= 2 && kelimeSay(en) <= 9 && kelimeSay(tr) <= 9 && !/[\/()_\[\]]|\.\.\./.test(en + tr);
    let bq = supabase.from("sentence_bank").select("class_no,unit_no,turkish,english,alternatives,distractors").eq("active", true);
    if (sinif) bq = bq.eq("class_no", sinif); else bq = bq.lt("class_no",10);
    if (uniteler.length) bq = bq.in("unit_no", uniteler);
    const { data: bd, error: be } = await bq.limit(400);
    const banka = (be ? [] : bd || []).filter((x: any) => uygun(String(x.english || "").trim(), String(x.turkish || "").trim())).map((x: any) => ({
      tr: String(x.turkish).trim(), en: String(x.english).trim(), alt: bol(x.alternatives, /\|/), ce: bol(x.distractors, /[,;]/), kaynak: "banka", unite: x.unit_no }));
    /* Sınıfa uygun Ders Çalış seviyeleri */
    const seviyeler = sinif <= 4 ? ["A1"] : sinif <= 6 ? ["A1", "A2"] : ["A2", "B1"];
    const { data: ld } = await supabase.from("lesson_topics").select("level,topic_name,content").eq("active", true);
    const ders: any[] = [];
    const al = (o: any, anahtarlar: string[]) => { for (const k of anahtarlar) if (o && o[k] != null && String(o[k]).trim()) return String(o[k]).trim(); return ""; };
    for (const t of ld || []) {
      if (!seviyeler.some(sv => String(t.level || "").toUpperCase().startsWith(sv))) continue;
      let orn: any = t.content?.ornekler;
      if (typeof orn === "string") { try { orn = JSON.parse(orn); } catch (_) { orn = []; } }
      if (!Array.isArray(orn)) continue;
      for (const o of orn) {
        let en = "", tr = "";
        if (typeof o === "string") { const p = o.split(/\s[-–=:]\s/); if (p.length === 2) { en = p[0].trim(); tr = p[1].trim(); } }
        else { en = al(o, ["en", "english", "ingilizce", "eng", "cumle", "sentence"]); tr = al(o, ["tr", "turkish", "turkce", "türkçe", "anlam", "ceviri"]); }
        en = en.replace(/<[^>]+>/g, ""); tr = tr.replace(/<[^>]+>/g, "");
        if (uygun(en, tr)) ders.push({ tr, en, alt: [], ce: [], kaynak: "ders", konu: t.topic_name });
      }
    }
    for (let i = ders.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ders[i], ders[j]] = [ders[j], ders[i]]; }
    return json({ ok: true, banka, ders: ders.slice(0, 60), seviyeler });
  }
  if (op === "konusmaEsAnlamlarGetir") {
    const { data } = await supabase.from("speech_synonyms").select("english,alternatives");
    return json((data || []).map((x: any) => ({ kelime: x.english, alternatifler: x.alternatives })));
  }
  if (op === "kategorileriGetir") {
    const { data } = await supabase.from("activity_categories").select("name").order("name");
    if (data && data.length) return json(data.map((x: any) => x.name));
    const { data: ac } = await supabase.from("activities").select("category");
    const l = [...new Set((ac || []).map((x: any) => x.category).filter(Boolean))];
    return json(l.length ? l : ["Etkinlikler", "Videolar"]);
  }
  if (op === "yeniPuanBildirimleriGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json([]);
    const { data: gv } = await supabase.from("extra_data").select("value").eq("student_id", s.id).eq("key_name", "puan_gorulen").maybeSingle();
    const simdi = new Date().toISOString();
    await supabase.from("extra_data").upsert({ student_id: s.id, key_name: "puan_gorulen", value: { t: simdi }, updated_at: simdi }, { onConflict: "student_id,key_name" });
    if (!gv || !gv.value || !gv.value.t) return json([]);
    const { data } = await supabase.from("points_transactions").select("id,change_amount,reason,created_at").eq("student_id", s.id).is("unique_key", null).gt("created_at", gv.value.t).order("created_at").limit(10);
    return json((data || []).map((x: any) => ({ id: x.id, degisim: Number(x.change_amount), sebep: x.reason, tarih: x.created_at })));
  }
  if (op === "sinifIciPuanVer") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const yon = num(body.degisim), deg = yon > 0 ? 0.3 : -2, applied: string[] = [], skipped: string[] = [];
    for (const name of arr(body.ogrenciler)) {
      const s = await studentByName(String(name)); if (!s) continue;
      const once = Number(s.points || 0), next = Math.round(Math.max(0, Math.min(100, once + deg)) * 10) / 10;
      if (next === once) { skipped.push(s.username); continue; }
      await supabase.from("students").update({ points: next }).eq("id", s.id);
      await supabase.from("points_transactions").insert({ student_id: s.id, change_amount: Math.round((next - once) * 10) / 10, balance_after: next, reason: temizMetin(body.sebep, 120) || "Ders içi performans" });
      applied.push(s.username);
    }
    const act = await supabase.from("class_point_actions").insert({ teacher_id: a.teacher_id, student_ids: applied, change_amount: deg, reason: body.sebep || "" }).select().single();
    return json({ status: "success", uygulanan: applied, atlanan: skipped, zamanDamgasi: act.data?.action_at || new Date().toISOString() });
  }

  // =================================================================== GİRİŞ
  if (op === "giris") {
    const username = String(body.ogrenci || "").trim();
    const password = String(body.sifre || "");
    const hedef = encName(username), ipHam = istemciIp(req), ip = "ip:" + ipHam, ipBilinir = ipHam !== "bilinmiyor";
    // [YAMA 8] 15 dakikada 5 hatalı denemeden sonra kilit.
    // [v5.0] Aynı ağdan 15 dakikada 200 hatalı deneme sınırı (okullar tek IP paylaştığı için yüksek tutuldu)
    if (await denemeSay("giris_hata", hedef, 15) >= 5) return json({ ok: false, mesaj: "Çok fazla hatalı deneme. 15 dakika sonra tekrar dene." });
    if (ipBilinir && await denemeSay("giris_hata_ip", ip, 15, true) >= 200) return json({ ok: false, mesaj: "Bu bağlantıdan çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar dene." });
    const hataYaz = async () => { await denemeYaz("giris_hata", hedef); if (ipBilinir) await denemeYaz("giris_hata_ip", ip); };
    // Hesap silindikten sonra giriş isteğiyle yeniden oluşturulmaz.
    /* [v4.0] Kullanıcı adı bir öğretmene aitse öğretmen oturumu (yönetici "teacher" dahil) */
    const ogrt = loginData(await supabase.from("teachers").select("*").ilike("username", likeKacir(username)).limit(2));
    if (ogrt && ogrt.length === 1) {
      const t = ogrt[0];
      if(t.username!=="teacher"){
        const grant=await supabase.from('teacher_portal_access').select('student_id').eq('teacher_id',t.id).maybeSingle();
        const linkedAccount = loginData(grant);
        let learner = linkedAccount ? loginData(await supabase.from('students').select('*').eq('id',linkedAccount.student_id).maybeSingle()) : null;
        if(!learner){
          if(!await verifyPassword(password,t.password_hash)){await hataYaz();return json({ok:false,mesaj:'Hatalı kullanıcı adı veya şifre.'},401);}
          if(await studentByNameGenel(t.username, true))return json({ok:false,mesaj:'Kişisel hesap eşleştirmesi için destek gerekiyor.'},409);
          const inserted=await supabase.from('students').insert({username:t.username,password_hash:t.password_hash,full_name:t.full_name,email:t.email,phone:t.phone,school:t.school,status:'approved',email_verification_required:true}).select('*').single();
          if(inserted.error)throw inserted.error;learner=inserted.data;await teacherPortal.apply(learner.id,t.id);await onboarding.welcome(learner);
        }
        if(!await verifyPassword(password,learner.password_hash)){await hataYaz();return json({ok:false,mesaj:'Hatalı kullanıcı adı veya şifre.'},401);}
        if(learner.status!=='approved'||learner.frozen_at)return json({ok:false,mesaj:'Kişisel hesabın aktif değil.'},403);
        return json({ok:true,token:await issueSession('student',learner.id),rol:'ogrenci',ogrenci:learner.username});
      }
      const dogru = await verifyPassword(password, t.password_hash);
      if(dogru && t.frozen_at)return json({ok:false,hesapDonuk:true,mesaj:"Hesabın dondurulmuş. Giriş ekranındaki Hesabımı yeniden aç bağlantısını kullan."},403);
      if (dogru && t.active === false) return json({ ok: false, mesaj: "Öğretmen hesabın henüz aktif değil. Yönetici onayından sonra giriş yapabilirsin." });
      if (dogru) {
        const token = await issueSession("teacher", undefined, t.id);
        await supabase.from("teachers").update({ last_login_at: new Date().toISOString() }).eq("id", t.id);
        return json({ ok: true, token, rol: "ogretmen", ogrenci: t.username, yonetici: !!t.is_admin });
      }
      await hataYaz();
      return json({ ok: false, mesaj: "Hatalı kullanıcı adı veya şifre." });
    }
    const s = await studentByName(username);
    if (!s || isClassroomGuest(s) || !(await verifyPassword(password, s.password_hash))) {
      await hataYaz();
      return json({ ok: false, mesaj: "Hatalı kullanıcı adı veya şifre." });
    }
    if(s.frozen_at)return json({ok:false,hesapDonuk:true,mesaj:"Hesabın dondurulmuş. Giriş ekranındaki Hesabımı yeniden aç bağlantısını kullan."},403);
    if (s.status === "pending") return json({ ok: false, emailDogrulamaGerekli:!!s.email_verification_required, mesaj:s.email_verification_required ? "E-posta adresine gönderdiğimiz bağlantıyla hesabını doğrula. Spam klasörünü de kontrol et." : "Hesabın henüz öğretmen onayı bekliyor. Onaylandığında giriş yapabilirsin." });
    if (s.status !== "approved") return json({ ok: false, mesaj: "Hesabın aktif değil. Öğretmeninle görüş." });
    const token = await issueSession("student", s.id);
    await supabase.from("students").update({ last_login_at: new Date().toISOString() }).eq("id", s.id);
    return json({ ok: true, token, rol: "ogrenci", ogrenci: s.username });
  }
  if (op === "ogretmenGiris") {
    const password = String(body.sifre || "");
    /* [v5.0] İki kilit: bağlantı başına (15 dk'da 10) ve hedef hesap başına (15 dk'da 20) */
    const ogrtIpHam = istemciIp(req), ogrtIp = "ip:" + ogrtIpHam;
    const ogrtHedef = "hedef:" + (encName(String(body.kullanici || "").trim()) || "panel");
    if (ogrtIpHam !== "bilinmiyor" && await denemeSay("ogretmen_hata", ogrtIp, 15) >= 10) return json({ ok: false, mesaj: "Çok fazla hatalı deneme. 15 dakika bekle." });
    if (await denemeSay("ogretmen_hata", ogrtHedef, 15) >= 20) return json({ ok: false, mesaj: "Çok fazla hatalı deneme. 15 dakika bekle." });
    let t: any = null;
    const kul = String(body.kullanici || "").trim();
    if (kul) t = (await supabase.from("teachers").select("*").ilike("username", likeKacir(kul)).eq("active", true).limit(2)).data?.[0] || null;
    else if (a?.role === "teacher" && a.teacher_id) t = (await supabase.from("teachers").select("*").eq("id", a.teacher_id).eq("active", true).maybeSingle()).data;
    else if (a?.role === "student" && a.student_id) {
      const { data: st } = await supabase.from("students").select("teacher_id").eq("id", a.student_id).maybeSingle();
      if (st?.teacher_id) t = (await supabase.from("teachers").select("*").eq("id", st.teacher_id).eq("active", true).maybeSingle()).data;
    }
    if (!t) t = (await supabase.from("teachers").select("*").eq("username", "teacher").eq("active", true).maybeSingle()).data;
    /* sınıftaki tablette: öğrencinin öğretmeni değilse yönetici şifresi de kabul edilir */
    let gecti = !!t && await verifyPassword(password, t.password_hash);
    if (!gecti && !kul) { const y = (await supabase.from("teachers").select("*").eq("username", "teacher").eq("active", true).maybeSingle()).data; if (y && y.id !== t?.id && await verifyPassword(password, y.password_hash)) { t = y; gecti = true; } }
    if (!gecti) { if (ogrtIpHam !== "bilinmiyor") await denemeYaz("ogretmen_hata", ogrtIp); await denemeYaz("ogretmen_hata", ogrtHedef); return json({ ok: false, mesaj: "Öğretmen şifresi hatalı." }); }
    if(t.frozen_at)return json({ok:false,mesaj:"Hesabın dondurulmuş. Önce hesabını yeniden aç."},403);
    const token = await issueSession("teacher", undefined, t.id);
    await supabase.from("teachers").update({ last_login_at: new Date().toISOString() }).eq("id", t.id);
    return json({ ok: true, token, rol: "ogretmen", ogretmen: t.full_name || t.username, yonetici: !!t.is_admin });
  }
  if (op === "cikis") {
    if (a) await supabase.from("portal_sessions").delete().eq("id", a.id);
    return json({ status: "success", ok: true });
  }

  /* [v4.0] Öğretmen kaydı: kendine özel öğretmen kodu verilir, yöneticiye e-posta gider.
     [v5.0] Hesap yönetici onaylayana kadar pasif kalır (herkesin öğretmen yetkisi alamaması için). */
  if (op === "ogretmenKayitOl") {
    return json({ok:false,mesaj:"İngilizce öğretmeni kaydı için güncel üyelik ekranını kullan."},410);
  }
  /* [v4.0] Öğretmenin kendi bilgileri (kodunu panelde görmek için) ve yöneticinin öğretmen listesi */
  if (op === "teacherBoardCatalog" || op === "teacherBoardPage") {
    const deny = await requireTeacher(a);
    if (deny) return deny;
    const books = new Map<string, [number, number]>([
      ["2", [11, 127]], ["3", [11, 155]], ["4", [9, 190]],
      ["5", [15, 171]], ["5a", [15, 201]], ["5b", [12, 180]],
      ["6", [15, 167]], ["7", [9, 192]], ["7c", [16, 200]], ["8", [9, 172]],
      ["9", [15, 161]], ["10", [17, 164]],
    ]);
    const key = body.book ?? "2";
    const range = books.get(key);
    if (!range) return json({ ok: false, mesaj: "Kitap bulunamadı." }, 404);
    const storage = supabase.storage.from("teacher-board-books");
    if (op === "teacherBoardCatalog") {
      const { data, error } = await storage.download(`grade-${key}/index.json`);
      if (!data || error) return json({ ok: false, mesaj: "Ders kitabı şu anda yüklenemedi." }, 503);
      return json(JSON.parse(await data.text()));
    }
    const page = Number(body.page);
    if (!Number.isInteger(page) || page < range[0] || page > range[1] || (key === "2" && page > 106 && page % 2 === 0)) {
      return json({ ok: false, mesaj: "Kitap sayfası bulunamadı." }, 404);
    }
    const { data, error } = await storage.createSignedUrl(`grade-${key}/${key === "2" ? "pages/" : ""}${page}.webp`, 90);
    if (!data || error) return json({ ok: false, mesaj: "Kitap sayfası yüklenemedi." }, 503);
    return json({ ok: true, url: data.signedUrl });
  }
  if (op === "ogretmenBilgim") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const [{ data: t }, { count }] = await Promise.all([supabase.from("teachers").select("username,full_name,email,school,invite_code,is_admin").eq("id", a.teacher_id).maybeSingle(),
      ogrFiltre(memberStudents(supabase.from("students").select("id", { count: "exact", head: true })).eq("status", "approved"))]);
    return json({ ok: true, kullanici: t?.username, adSoyad: t?.full_name, email: t?.email, kurum: t?.school, kod: t?.invite_code, yonetici: !!t?.is_admin, ogrenciYonetimi: studentManagement.allowed(a), ogrenciSayisi: count || 0 });
  }
  if (op === "ogretmenleriGetir") {
    const deny = await requireTeacher(a); if (deny) return deny;
    if (!a.yonetici) return json({ ok: false, mesaj: "Sadece yönetici." }, 403);
    const [{ data: tl }, { data: st }] = await Promise.all([supabase.from("teachers").select("id,username,full_name,email,school,invite_code,is_admin,active,created_at,last_login_at").order("created_at"), memberStudents(supabase.from("students").select("teacher_id")).eq("status", "approved")]);
    const say = new Map<string, number>(); (st || []).forEach((x: any) => say.set(x.teacher_id || "-", (say.get(x.teacher_id || "-") || 0) + 1));
    return json({ ok: true, bagimsiz: say.get("-") || 0, liste: (tl || []).map((t: any) => ({ id: t.id, kullanici: t.username, adSoyad: t.full_name, email: t.email, kurum: t.school, kod: t.invite_code, yonetici: !!t.is_admin, aktif: t.active !== false, ogrenci: say.get(t.id) || 0, kayit: t.created_at, sonGiris: t.last_login_at })) });
  }
  if (op === "ogretmenAktifPasif") {
    const deny = await requireTeacher(a); if (deny) return deny;
    if (!a.yonetici) return json({ ok: false, mesaj: "Sadece yönetici." }, 403);
    const { data: t } = await supabase.from("teachers").select("id,is_admin,active,last_login_at,email,full_name,username,invite_code").eq("id", String(body.id || "")).maybeSingle();
    if (!t || t.is_admin) return json({ ok: false, mesaj: "Bu hesap değiştirilemez." });
    await supabase.from("teachers").update({ active: bool(body.aktif) }).eq("id", t.id);
    /* [v5.0] İlk onayda öğretmene "hesabınız açıldı" e-postası */
    if (bool(body.aktif) && t.active === false && !t.last_login_at && epostaGecerli(t.email))
      await kuyrugaEkle({ to_email: String(t.email).trim(), kind: "ogretmen_kayit", subject: "Diji-Medu İngilizce öğretmen hesabınız açıldı",
        html: mailKabugu("Hesabınız açıldı", `<p>Merhaba ${hk(t.full_name || t.username)},</p><p>Öğretmen hesabınız onaylandı. Artık <b>${hk(t.username)}</b> kullanıcı adıyla giriş yapabilirsiniz.</p><p style="font-size:18px">Öğretmen kodunuz: <b style="letter-spacing:3px">${hk(t.invite_code || "")}</b></p><p>Öğrencileriniz kayıt olurken bu kodu yazarsa size bağlanır.</p><p style="text-align:center"><a href="${PORTAL_URL}" style="display:inline-block;background:#7c3aed;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:bold">Portala git</a></p>`) });
    if (!bool(body.aktif)) await supabase.from("portal_sessions").delete().eq("teacher_id", t.id);
    await audit(a, "ogretmenAktifPasif", String(t.id), { aktif: bool(body.aktif) });
    return json({ ok: true });
  }
  /* [v4.0] Bağımsız öğrenci sonradan öğretmen koduyla öğretmenine bağlanabilir */
  if (op === "ogretmenKoduBagla" || op === "ogretmenDavetOnizle") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const kod = String(body.kod || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const { ogretmen: t, sinif: kodSinif } = await kodlaOgretmen(kod, "id,full_name,username,email,active,frozen_at");
    if (!t || t.active !== true || t.frozen_at) return json({ ok: false, mesaj: "Öğretmen kodu bulunamadı." });
    if (s.teacher_id) return json({ ok: false, alreadyLinked: s.teacher_id === t.id, otherTeacher: s.teacher_id !== t.id, mesaj: s.teacher_id === t.id ? "Zaten bu öğretmene bağlısınız." : "Zaten bir öğretmene bağlısın." });
    const sinifKontrol = classCodeCheck(kodSinif, s.class_no);
    if (!sinifKontrol.ok) return json({ ok: false, mesaj: sinifKontrol.mesaj });
    if (op === "ogretmenDavetOnizle") return json({ ok: true, ogretmen: t.full_name || t.username });
    const linked = await supabase.from("students").update(sinifKontrol.branch ? { teacher_id: t.id, branch: sinifKontrol.branch } : { teacher_id: t.id }).eq("id", s.id).is("teacher_id", null).select("id").maybeSingle();
    if (linked.error || !linked.data) return json({ ok: false, mesaj: "Bağlantı kurulamadı veya artık başka bir öğretmene bağlısın." });
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(t.email || "").trim())) await kuyrugaEkle({ to_email: String(t.email).trim(), kind: "kayit", student_id: s.id, subject: `${s.username} artık senin öğrencin`,
      html: mailKabugu("Yeni Öğrenci", `<p><b>${hk(s.username)}</b> öğretmen kodunu girerek sana bağlandı. Artık onun değerlendirmelerini, mesajlarını ve ödevlerini sen yönetiyorsun.</p>`) });
    return json({ ok: true, ogretmen: t.full_name || t.username });
  }
  if (op === "kayitOl") {
    // [YAMA 9] doğrulama + katmanlı kayıt sınırı (zararlı kod ve sahte kayıt koruması)
    const username = String(body.ogrenciAdi || "").trim().replace(/\s+/g, " ");
    const password = String(body.sifre || "");
    const teacherApplication = body.requestTeacherAccess === true;
      if(teacherApplication&&body.englishTeacher!==true)return json({ok:false,status:'error',mesaj:'İngilizce öğretmeni olduğunu onayla.'},400);
    /* [v4.7] Kullanıcı adı artık takma ad: herkese görünür, gerçek ad olmamalı. Gerçek ad ayrı alanda, sadece öğretmen görür. */
    if (!/^[A-Za-zÇĞİÖŞÜçğıöşü0-9._-]{3,20}$/.test(username)) return json({ status: "error", message: "Kullanıcı adı 3-20 karakter olmalı; harf, rakam, nokta, alt çizgi ya da tire kullanabilirsin. Boşluk olmaz." });
    const adSoyad = String(body.adSoyad || "").trim().replace(/\s+/g, " ");
    if ((body.registrationVersion!==2||teacherApplication||adSoyad)&&!/^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû .'-]{3,60}$/.test(adSoyad)) return json({ status: "error", message: "Öğrencinin adını ve soyadını yaz (sadece harf, 3-60 karakter)." });
    if (adSoyad&&sadeHarf(username) === sadeHarf(adSoyad)) return json({ status: "error", message: "Kullanıcı adın gerçek adınla aynı olmasın. Herkesin göreceği bir takma ad seç." });
    if (password.length < OGRENCI_SIFRE_MIN || password.length > 64) return json({ status: "error", message: `Şifre ${OGRENCI_SIFRE_MIN}-64 karakter olmalı.` });
    let learnerProfile, selectedClass;try{learnerProfile=normalizeLearnerProfile(body.learnerProfile,body.sinif,body.ogrenimTuru||"school",{allowUnknownAge:teacherApplication,compactRegistration:body.registrationVersion===2});selectedClass=learnerClass(learnerProfile,body.sinif,{requireHighGrade:body.registrationVersion===2});}catch(e){return json({status:"error",message:e.message},400);}
    /* [v4.1] Yeni kayıtlarda geçerli veli telefonu ve e-postası zorunlu */
    {const mailCheck=await validateRegistrationEmail(body.email);if(!mailCheck.ok)return json({ok:false,status:"error",message:mailCheck.message,mesaj:mailCheck.message},mailCheck.temporary?503:400);}
    const telHam = String(body.telefon || "").replace(/\D/g, "");
    const tel = telHam.length === 10 && telHam[0] === "5" ? "0" + telHam : telHam.length === 11 && telHam.startsWith("05") ? telHam : telHam.length === 12 && telHam.startsWith("905") ? "0" + telHam.slice(2) : "";
    if ((telHam||!learnerProfile.version||teacherApplication)&&!tel) return json({ status: "error", message: "Geçerli bir telefon numarası yaz (05XX XXX XX XX)." });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(body.email || "").trim())) return json({ status: "error", message: "Geçerli bir e-posta adresi yaz. Onay ve gelişim raporları bu adrese gelecek." });
    const school = temizMetin(body.okul || "",120).replace(/\s+/g," ").trim();
    const city = teacherApplication && typeof body.okulIl === "string" ? temizMetin(body.okulIl,40).replace(/\s+/g," ").trim() : "";
    const district = teacherApplication && typeof body.okulIlce === "string" ? temizMetin(body.okulIlce,60).replace(/\s+/g," ").trim() : "";
    if (teacherApplication && (!city || !district || !school || typeof body.okul !== "string")) return json({ status: "error", message: "Öğretmen başvurusu için il, ilçe ve okul adını yaz." },400);
    const quota=await registrationQuota(req,username,String(body.email||""));
    if(quota!=="ok")return json({status:"error",message:quota==="limited"?"Çok fazla kayıt denemesi. Daha sonra tekrar dene.":"Kayıt hizmeti geçici olarak yoğun. Biraz sonra tekrar dene."});
    const existing = await studentByName(username);
    if (existing && existing.status !== "rejected") return json({ status: "error", message: "Bu kullanıcı adı zaten kayıtlı." });
    const { data: ayniOgrt } = await supabase.from("teachers").select("id").ilike("username", likeKacir(username)).limit(1);
    if (ayniOgrt && ayniOgrt.length) return json({ status: "error", message: "Bu kullanıcı adı zaten kayıtlı." });
    /* [v4.0] İsteğe bağlı öğretmen kodu: girilirse o öğretmene bağlanır, boşsa bağımsız */
    const kod = String(body.ogretmenKodu || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    let ogretmen: any = null;
    const kodBul = kod ? await kodlaOgretmen(kod) : { ogretmen: null, sinif: null };
    if (kod) {
      ogretmen = kodBul.ogretmen;
      if (!ogretmen || ogretmen.active === false) return json({ status: "error", message: "Öğretmen kodu bulunamadı. Kodu kontrol et ya da boş bırakıp bağımsız kayıt ol." });
    }
    const sinifKontrol = classCodeCheck(kodBul.sinif, selectedClass);
    if (!sinifKontrol.ok) return json({ status: "error", message: sinifKontrol.mesaj });
    if (body.kvkkOnay!==true || !body.kvkkOnayTarihi || (!learnerProfile.version&&learnerProfile.purpose!=="independent"&&(!Number.isInteger(Number(body.sinif)) || Number(body.sinif)<1 || Number(body.sinif)>10 || !String(body.sube||"").trim()))) return json({status:"error",message:"Sınıf, şube ve veli bilgilendirme beyanı gerekli."},400);
    const payload = {
      username, full_name: adSoyad || null, school: teacherApplication ? [city,district,school].join(" · ") : school || null, password_hash: await hashPassword(password), phone: tel || null,
      class_no: selectedClass, branch: sinifKontrol.branch || temizMetin(body.sube, 10) || null,
      email: String(body.email || "").trim().slice(0, 120), status: "approved", email_verification_required:true, email_verified_at:null,
      kvkk_approved_at: body.kvkkOnayTarihi || new Date().toISOString()
    };
    (payload as any).teacher_id = ogretmen ? ogretmen.id : null;
    const saved = existing ? await supabase.from("students").update(payload).eq("id",existing.id).select("id,username,email").single() : await supabase.from("students").insert(payload).select("id,username,email").single();
    if(saved.error||!saved.data)return json({status:"error",message:"Kayıt oluşturulamadı. Biraz sonra tekrar dene."},503);
    await saveLearnerProfile(supabase,saved.data.id,learnerProfile);
    try{await seedLearningRoute(supabase,saved.data.id,learnerProfile,selectedClass);}catch(err){console.error('kayit route',err);}
    // Teacher signup already includes school/city/district/phone; no second application.
    // A code is reserved now, but carries NO teacher privilege until owner approval.
    let teacherCode=null;
    if(teacherApplication){try{teacherCode=await teacherPortal.trackSignup(saved.data.id);}catch(err){console.error('teacher signup code',err);}}
    /* Optional, unticked registration checkbox (never a condition of registration): weekly progress / Papi news e-mail. */
    if(body.ilerlemeMailOnay===true){try{const e=String(saved.data.email||"").trim().toLowerCase();if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){const at=new Date().toISOString();const r=await supabase.from("extra_data").upsert({student_id:saved.data.id,key_name:"progress_mail_consent_v1",value:{at,source:"registration_checkbox",email:e},updated_at:at},{onConflict:"student_id,key_name"});if(r?.error)console.error("progress mail consent",r.error.message);}}catch(err){console.error("progress mail consent",err);}}
    if(teacherCode)await yeniOgretmenYoneticiBildirimi(saved.data);
    let mailQueued=true;try { await onboarding.welcome(saved.data); }catch(_){mailQueued=false;}
    const token=await issueSession("student",saved.data.id);
    return json({status:"success",token,ogrenci:saved.data.username,emailDogrulamaGerekli:true,mailQueued,...(teacherApplication?{teacherAccount:true,teacherCode}:{}),message:"Hesabın hazır! Uygulamayı kullanabilirsin. E-posta adresini gelen bağlantıyla doğrulamayı unutma."});
  }

  /* [v4.7] ŞİFRE: telefonla sıfırlama kapatıldı (telefonu bilen biri hesabı ele geçirebiliyordu).
     Unutulan şifre → veli e-postasına tek kullanımlık, 1 saat geçerli bağlantı.
     Giriş yapmışken değiştirme → mevcut şifre gerekir. */
  if (op === "sifreDegistir") {
    return json({ status: "error", message: "Bu yöntem güvenlik nedeniyle kapatıldı. Giriş ekranındaki \"Şifremi unuttum\" ile veli e-postasına bağlantı iste." }, 410);
  }
  if (op === "sifreSifirlamaIste") {
    const username = String(body.ogrenciAdi || "").trim(), email = String(body.email || "").trim().toLowerCase();
    if (!username || !epostaGecerli(email)) return json({ ok: false, mesaj: "Kullanıcı adını ve kayıtlı veli e-postasını yaz." }, 400);
    if (await denemeSay("sifre_link", encName(username), 60) >= 3 || await denemeSay("sifre_link", "genel", 60) >= 60) return json({ ok: false, mesaj: "Çok fazla istek. Bir saat sonra tekrar dene." }, 429);
    await denemeYaz("sifre_link", encName(username)); await denemeYaz("sifre_link", "genel");
    const genel = { ok: true, mesaj: "Bilgiler doğruysa veli e-postasına şifre yenileme bağlantısı gönderdik. Gelen kutusunu ve spam klasörünü kontrol et. Bağlantı 1 saat geçerli." };
    const s = await studentByNameGenel(username);
    /* Kimin kayıtlı olduğu belli olmasın diye eşleşmese de aynı cevap verilir */
    if (!s || s.status !== "approved" || String(s.email || "").trim().toLowerCase() !== email) return json(genel);
    const token = crypto.randomUUID() + crypto.randomUUID(), simdi = new Date().toISOString();
    await supabase.from("dm_password_resets").update({ used_at: simdi }).eq("student_id", s.id).is("used_at", null);
    const ins = await supabase.from("dm_password_resets").insert({ student_id: s.id, token_hash: await sha256(token), expires_at: new Date(Date.now() + 3600000).toISOString() });
    if (ins.error) { console.error("dm_password_resets", ins.error.message); return json({ ok: false, mesaj: "Şu anda bağlantı gönderilemiyor. Öğretmeninden şifreni sıfırlamasını iste." }, 503); }
    const link = PORTAL_URL + "sifre-yenile.html#token=" + encodeURIComponent(token);
    await kuyrugaEkle({ student_id: s.id, to_email: String(s.email).trim(), kind: "kayit", subject: `Şifre yenileme – ${s.username}`,
      text_body: `${s.username} hesabı için şifre yenileme bağlantısı: ${link}\nBağlantı 1 saat geçerli ve tek kullanımlıktır. Bu isteği siz yapmadıysanız bu e-postayı yok sayın.`,
      html: mailKabugu("Şifre Yenileme", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> hesabı için şifre yenileme istendi. Yeni şifre belirlemek için aşağıdaki düğmeye dokunun.</p><p style="text-align:center;margin:24px 0"><a href="${link}" style="display:inline-block;background:#7c3aed;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font-weight:bold">Yeni şifre belirle</a></p><p>Bağlantı <b>1 saat</b> geçerlidir ve bir kez kullanılabilir. Bu isteği siz yapmadıysanız e-postayı yok sayabilirsiniz; şifre değişmez.</p>`) });
    await audit(null, "sifreSifirlamaIste", s.username, {});
    return json(genel);
  }
  if (op === "sifreSifirla") {
    const token = String(body.token || ""), yeni = String(body.yeniSifre || "");
    if (!/^[a-f0-9-]{72}$/i.test(token)) return json({ ok: false, mesaj: "Bağlantı geçersiz. Yeni bağlantı iste." }, 400);
    if (yeni.length < OGRENCI_SIFRE_MIN || yeni.length > 64) return json({ ok: false, mesaj: `Yeni şifre ${OGRENCI_SIFRE_MIN}-64 karakter olmalı.` }, 400);
    if (await denemeSay("sifre_token", "genel", 15) >= 100) return json({ ok: false, mesaj: "Çok fazla deneme. Biraz sonra tekrar dene." }, 429);
    const gecersiz = () => json({ ok: false, mesaj: "Bağlantının süresi dolmuş ya da daha önce kullanılmış. Giriş ekranından yeni bağlantı iste." }, 400);
    const { data: r } = await supabase.from("dm_password_resets").select("id,student_id,expires_at,used_at").eq("token_hash", await sha256(token)).maybeSingle();
    if (!r || r.used_at || Date.parse(r.expires_at) <= Date.now()) { await denemeYaz("sifre_token", "genel"); return gecersiz(); }
    const passwordHash=await hashPassword(yeni);
    const kullan = await supabase.from("dm_password_resets").update({ used_at: new Date().toISOString() }).eq("id", r.id).is("used_at", null).select("id");
    if (kullan.error || !kullan.data?.length) return gecersiz();
    const { data: s } = await supabase.from("students").select("id,username,email,status").eq("id", r.student_id).maybeSingle();
    if (!s || s.status !== "approved") return json({ ok: false, mesaj: "Hesap aktif değil. Öğretmeninle görüş." }, 403);
    await supabase.from("students").update({ password_hash: passwordHash, updated_at: new Date().toISOString() }).eq("id", s.id);
    await supabase.from("portal_sessions").delete().eq("student_id", s.id);
    await audit(null, "sifreSifirla", s.username, {});
    if (epostaGecerli(s.email)) await kuyrugaEkle({ student_id: s.id, to_email: String(s.email).trim(), kind: "kayit", subject: `Şifre değiştirildi – ${s.username}`,
      html: mailKabugu("Güvenlik Bildirimi", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> hesabının şifresi e-posta bağlantısıyla ${trTarih(new Date().toISOString())} tarihinde yenilendi.</p><p>Bu işlemi siz yapmadıysanız lütfen öğretmenle hemen iletişime geçin.</p>`) });
    return json({ ok: true, ogrenci: s.username, mesaj: "Şifren yenilendi. Yeni şifrenle giriş yapabilirsin." });
  }
  if (op === "sifremiDegistir") {
    if (!a || a.role !== "student" || !a.student_id) return json({ ok: false, hata: "oturum", mesaj: "Önce giriş yapmalısın." }, 401);
    const { data: s } = await supabase.from("students").select("id,username,email,password_hash").eq("id", a.student_id).maybeSingle();
    if (!s) return bulunamadi();
    const hedef = encName(s.username), yeni = String(body.yeniSifre || "");
    if (await denemeSay("giris_hata", hedef, 15) >= 5) return json({ ok: false, mesaj: "Çok fazla hatalı deneme. 15 dakika sonra tekrar dene." }, 429);
    if (!(await verifyPassword(String(body.mevcutSifre || ""), s.password_hash))) {
      await denemeYaz("giris_hata", hedef);
      return json({ ok: false, mesaj: "Mevcut şifren yanlış. Hatırlamıyorsan \"Şifremi unuttum\" ile e-posta bağlantısı iste." }, 403);
    }
    if (yeni.length < OGRENCI_SIFRE_MIN || yeni.length > 64) return json({ ok: false, mesaj: `Yeni şifre ${OGRENCI_SIFRE_MIN}-64 karakter olmalı.` }, 400);
    await supabase.from("students").update({ password_hash: await hashPassword(yeni), updated_at: new Date().toISOString() }).eq("id", s.id);
    await supabase.from("portal_sessions").delete().eq("student_id", s.id).neq("id", a.id);   /* bu cihaz açık kalır, diğerleri kapanır */
    await audit(a, "sifremiDegistir", s.username, {});
    if (epostaGecerli(s.email)) await kuyrugaEkle({ student_id: s.id, to_email: String(s.email).trim(), kind: "kayit", subject: `Şifre değiştirildi – ${s.username}`,
      html: mailKabugu("Güvenlik Bildirimi", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> hesabının şifresi ${trTarih(new Date().toISOString())} tarihinde değiştirildi.</p><p>Bu değişikliği siz yapmadıysanız lütfen öğretmenle hemen iletişime geçin.</p>`) });
    return json({ ok: true, mesaj: "Şifren değiştirildi." });
  }

  // [v3.7] Öğretmen panelinden öğrenci şifresi sıfırlama (eski şifre görülmez, yenisi belirlenir)
  if (op === "ogrenciSifreSifirla") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const s = await studentByName(String(body.ogrenci || ""));
    if (!s) return json({ ok: false, mesaj: "Öğrenci bulunamadı." }, 404);
    const yeni = String(body.yeniSifre || "").trim();
    if (yeni.length < 4 || yeni.length > 64) return json({ ok: false, mesaj: "Yeni şifre 4-64 karakter olmalı." }, 400);
    await supabase.from("students").update({ password_hash: await hashPassword(yeni), updated_at: new Date().toISOString() }).eq("id", s.id);
    await supabase.from("portal_sessions").delete().eq("student_id", s.id);   /* öğrencinin açık oturumları kapanır */
    await audit(a, "ogrenciSifreSifirla", s.username, {});
    return json({ ok: true, mesaj: `${s.username} için yeni şifre kaydedildi.`, ogrenci: s.username });
  }

  // Ödevler
  const hedefOgrenciler = async (sinifNo: number, sube: string) => {
    const data = await hepsiniGetir(() => ogrFiltre(memberStudents(supabase.from("students").select("id,branch")).eq("status", "approved").eq("class_no", sinifNo)).order("id"));
    return data.filter((x: any) => !sube || encName(x.branch) === encName(sube));
  };
  if (op === "odevVer") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const sinifNo = num(body.sinif), sube = String(body.sube || "").trim();
    if (!Number.isInteger(sinifNo) || sinifNo < 1 || sinifNo > 12) return json({ ok: false, mesaj: "Sınıf seçmelisin." }, 400);
    const liste = arr(body.odevler);
    if (!liste.length || liste.length > 40) return json({ ok: false, mesaj: "1–40 arasında içerik seçmelisin." }, 400);
    const satirlar = [];
    for (const o of liste) {
      const assignment = o && contentAssignment({kind:o.tur,level:o.seviye,category:o.kategori,topic:o.konu,storyId:o.storyId});
      if (!assignment) return json({ ok: false, mesaj: "Geçerli bir konu anlatımı, hikâye veya diyalog seç." }, 400);
      satirlar.push(assignment);
    }
    const ortak = { teacher_id: a.teacher_id || null, class_no: sinifNo, branch: sube, due_date: String(body.sonTarih || "").slice(0, 10) || null, note: String(body.not || "").slice(0, 300) || null, active: true };
    const ogr = await hedefOgrenciler(sinifNo, sube);
    if (!ogr.length) return json({ok:false,mesaj:"Bu sınıfta kayıtlı öğrenci yok."},400);
    const assignedStudentIds = ogr.map((student:any) => student.id);
    const { error } = await supabase.from("assignments").insert(satirlar.map(x => ({
      ...ortak, ...x, payload: {...x.payload, assignedStudentIds}
    })));
    if (error) return json({ ok: false, mesaj: error.message }, 500);
    await audit(a, "odevVer", `${sinifNo}${sube ? "/" + sube : ""}`, { adet: satirlar.length });
    return json({ ok: true, eklenen: satirlar.length, ogrenciSayisi: ogr.length });
  }
  if (op === "odevListesiOgretmen") {
    const deny = await requireTeacher(a); if (deny) return deny;
    // Portal teachers see only their own assignments, including both PDF types.
    const ownScope = (query: any) => a.teacher_portal_access_id ? query.eq("teacher_id", a.teacher_id) : ogrFiltre(query);
    const loadAll = async (query: () => any) => {
      const rows: any[] = [];
      for (let offset = 0;; offset += 500) {
        const {data,error} = await query().range(offset,offset+499);
        if(error||!data)throw error||Error("Ödevler yüklenemedi.");
        rows.push(...data);
        if(data.length<500)return rows;
      }
    };
    let odevler: any[], durum: any[] = [], ogr: any[];
    try {
      const queryAssignments=()=>ownScope(supabase.from("assignments").select("*").eq("active",true)).order("created_at",{ascending:false}).order("id",{ascending:false});
      const foundAssignments=a.teacher_portal_access_id||yoneticiOlmayan(a) ? await loadAll(queryAssignments) : await (async()=>{const {data,error}=await queryAssignments().limit(150);if(error)throw error;return data||[];})();
      odevler=foundAssignments.filter((o:any)=>(assignmentKind(o)!=="worksheet"&&o.payload?.lessonBook!==true)||o.teacher_id===a.teacher_id);
      const ids=odevler.map((x:any)=>x.id);
      for(let offset=0;offset<ids.length;offset+=50){
        durum.push(...await loadAll(()=>supabase.from("assignment_status").select("assignment_id,student_id,stars,score").in("assignment_id",ids.slice(offset,offset+50)).order("assignment_id").order("student_id")));
      }
      ogr=ids.length?await loadAll(()=>ownScope(memberStudents(supabase.from("students").select("id,username,branch,class_no,teacher_id")).eq("status","approved")).order("id")):[];
    } catch {
      return json({ok:false,mesaj:"Ödevler yüklenemedi. Tekrar dene."},503);
    }
    const Yo = await yoneticiler();
    const yapan = new Map<string, any>(); (durum || []).forEach((x: any) => yapan.set(x.assignment_id + "|" + x.student_id, x));
    return json({ ok: true, liste: (odevler || []).map((o: any) => {
      const hedef = ogr.filter((s: any) => assignmentBelongs(o,s,Yo.ids));
      const yapti = hedef.filter((s: any) => yapan.has(o.id + "|" + s.id)).map((s: any) => s.username);
      return { id: o.id, tur: assignmentKind(o), baslik: o.title, sinif: o.class_no, sube: o.branch, sonTarih: o.due_date, not: o.note, atandi: o.created_at, hedef: hedef.length, yapanlar: yapti, yapmayanlar: hedef.map((s: any) => s.username).filter((x: string) => !yapti.includes(x)), ...(o.payload?.lessonBook===true?{lessonBook:true,seviye:o.payload.seviye,kategori:o.payload.kategori,sonuclar:hedef.filter((s:any)=>yapan.has(o.id+'|'+s.id)).map((s:any)=>({ogrenci:s.username,puan:yapan.get(o.id+'|'+s.id).score}))}:{}), ...(['worksheet','listenPick'].includes(assignmentKind(o))?{soruSayisi:(o.payload.questions||o.payload.cards).length,sonuclar:hedef.filter((s:any)=>yapan.has(o.id+'|'+s.id)).map((s:any)=>({ogrenci:s.username,puan:yapan.get(o.id+'|'+s.id).score}))}:{}) };
    }) });
  }
  if (op === "odevSil") {
    const deny = await requireTeacher(a); if (deny) return deny;
    await ogrFiltre(supabase.from("assignments").update({ active: false }).eq("id", num(body.id)));
    await audit(a, "odevSil", String(body.id), {});
    return json({ ok: true });
  }
  if (op === "odevlerim") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json({ ok: true, liste: [] });
    try {
      const rawId = String(q.get("assignmentId") || "");
      if (rawId && !/^[1-9][0-9]{0,17}$/.test(rawId)) return json({ok:false,mesaj:"Geçersiz ödev."},400);
      const records = await studentAssignments(supabase, s, async () => (await yoneticiler()).ids, rawId || undefined);
      return json({ ok: true, liste: records.map(({assignment:o, completion}) => ({
        id: o.id, tur: assignmentKind(o), baslik: o.title, veri: assignmentKind(o)==='worksheet'?worksheetPublic(o.payload):publicAssignmentPayload(o.payload), sonTarih: o.due_date,
        not: o.note, atandi: o.created_at, yapildi: Boolean(completion), yildiz: completion?.stars || 0, puan:completion?.score??null
      })) });
    } catch {
      return json({ok:false,mesaj:"Ödevler yüklenemedi. Tekrar dene."},503);
    }
  }
  if (op === "odevTamamla") {
    const name = String(body.ogrenci || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const { data: o } = await supabase.from("assignments").select("*").eq("id", num(body.id)).eq("active", true).maybeSingle();
    const Yt = await yoneticiler();
    if (!o || !assignmentBelongs(o, s, Yt.ids)) return json({ ok: false, mesaj: "Bu ödev sana ait değil." }, 403);
    if (o.kind === "oyun" && num(body.yildiz) < num(o.payload?.hedefYildiz, 1)) return json({ ok: false, mesaj: "Hedef yıldıza ulaşılmadı." });
    const kind = assignmentKind(o);
    if(o.payload?.lessonBook===true)return json({ok:false,mesaj:'Bu ödevi tamamlamak için dersin testini uygulama içinden bitir.'},403);
    if(kind==='listenPick'){
      if(a.role!=='student'||a.teacher_portal_access_id)return json({ok:false,mesaj:'Öğrenci oturumu gerekli.'},403);
      const result=gradeListenPick(o.payload,body.answers);
      if(!result)return json({ok:false,mesaj:'Tüm sorulara geçerli cevap ver.'},400);
      const saved=await supabase.from('assignment_status').upsert({assignment_id:o.id,student_id:s.id,score:result.score},{onConflict:'assignment_id,student_id',ignoreDuplicates:true});
      if(saved.error)return json({ok:false,mesaj:'Ödev kaydedilemedi. Tekrar dene.'},503);
      const recorded=await supabase.from('assignment_status').select('score').eq('assignment_id',o.id).eq('student_id',s.id).single();
      if(recorded.error)return json({ok:false,mesaj:'Ödev sonucu okunamadı. Tekrar dene.'},503);
      return json({ok:true,...result,recordedScore:recorded.data.score});
    }
    if(kind==='worksheet'){
      if(a.role!=='student'||a.teacher_portal_access_id||!assignmentBelongs(o,s,Yt.ids))return json({ok:false,mesaj:'Bu çalışma kâğıdı sana ait değil.'},403);
      const result=gradeWorksheet(o.payload,body.answers);
      if(!result)return json({ok:false,mesaj:'Tüm sorulara geçerli cevap ver.'},400);
      const saved=await supabase.from('assignment_status').upsert({assignment_id:o.id,student_id:s.id,score:result.score},{onConflict:'assignment_id,student_id',ignoreDuplicates:true});
      if(saved.error)return json({ok:false,mesaj:'Ödev kaydedilemedi. Tekrar dene.'},503);
      const stored=await supabase.from('assignment_status').select('score').eq('assignment_id',o.id).eq('student_id',s.id).single();
      if(stored.error)return json({ok:false,mesaj:'Ödev sonucu okunamadı. Tekrar dene.'},503);
      return json({ok:true,...result,recordedScore:stored.data.score});
    }
    if (kind === "hikaye" || kind === "diyalog") {
      if (a.role !== "student" || a.teacher_portal_access_id) return json({ ok: false, mesaj: "Öğrenci oturumu gerekli." }, 403);
      if (!await storyAssignmentCompleted(supabase, s.id, o)) return json({ ok: false, mesaj: "Önce metnin tüm sorularını tamamla." }, 400);
    }
    const { error } = await supabase.from("assignment_status").upsert({ assignment_id: o.id, student_id: s.id, score: num(body.puan) || null, stars: num(body.yildiz) || null }, { onConflict: "assignment_id,student_id", ignoreDuplicates: true });
    if (error) return json({ ok: false, mesaj: "Ödev teslimi kaydedilemedi. Tekrar dene." }, 503);
    return json({ ok: true });
  }

  // ============================================================ HERKESE AÇIK İÇERİK
  // Kelime parkuru: word_bank ünite kapsamı ile speech_synonyms alternatiflerini birleştir.
  // Kullanıcının kişisel bilgilerini döndürmez; yalnızca etkin ders içeriği.
  if (op === "parkurSozlukGetir") {
    const cls=Number(val(body,q,"sinif")), unit=Number(val(body,q,"unite"));
    if(!Number.isInteger(cls)||cls<1||cls>12||!Number.isInteger(unit)||unit<1||unit>100)
      return json({ok:false,mesaj:"Geçersiz sınıf veya ünite."},400);
    const {data:wb,error:we}=await supabase.from("word_bank").select("english")
      .eq("active",true).eq("class_no",cls).eq("unit_no",unit).limit(1500);
    if(we)return json({ok:false,mesaj:"Kelime havuzu yüklenemedi."},503);
    const terms=[...new Set((wb||[]).map((w:any)=>String(w.english||"").trim()).filter(Boolean))];
    if(!terms.length)return json({ok:true,entries:[]});
    const entries:any[]=[];
    for(let i=0;i<terms.length;i+=100) {
      const {data,error}=await supabase.from("speech_synonyms")
        .select("english,alternatives").in("english",terms.slice(i,i+100)).limit(1000);
      if(error)return json({ok:false,mesaj:"Alternatif sözcükler yüklenemedi."},503);
      entries.push(...(data||[]));
    }
    return json({ok:true,entries});
  }
  if(op==='publicCatalogIndex')return cachedContent(req,'public-catalog-index',async()=>{
    const headers=new Headers(req.headers);headers.set('accept-encoding','identity');const words=await publicWords(new Request(req.url,{headers}),true);
    const {data,error}=await supabase.from('lesson_topics').select('level,category,topic_name,content').eq('active',true).order('sort_no');if(error)throw error;
    return {wordsVersion:words.headers.get('X-Diji-Content-Version'),lessons:await Promise.all((data||[]).map(async(x:any)=>({level:x.level,category:x.category,topic:x.topic_name,key:JSON.stringify([x.level,x.category,x.topic_name]),version:await sha256(JSON.stringify(lessonPayload(x.content)))})))};
  });
  if(op==='publicCatalogVersion'){
    const kind=String(val(body,q,'kind')),headers=new Headers(req.headers);headers.set('accept-encoding','identity');
    const plainRequest=new Request(req.url,{headers});
    const response=kind==='words'?await publicWords(plainRequest,true):kind==='lesson'?await publicLesson(plainRequest,String(val(body,q,'seviye')),String(val(body,q,'kategori')),String(val(body,q,'konu'))):null;
    if(!response)return json({ok:false},400);
    return json({ok:true,version:response.headers.get('X-Diji-Content-Version')});
  }
  if(op==='kelimelerGetir')return publicWords(req,String(val(body,q,'compact'))==='1');
  if (op === "ozellikListesiGetir") {
    const deny = await requireTeacher(a); if (deny) return deny;   /* [v5.0] öğrenci adları içerebilir */
    const { data } = await supabase.from("feature_flags").select("code,name,target_type,target_value,enabled").order("name");
    return json((data || []).map(x => ({ kod: x.code, ad: x.name || x.code, hedefTipi: x.target_type, hedefDegeri: x.target_value, durum: x.enabled })));
  }
  if (op === "dogruYanlisSorulariGetir") {
    const code = String(val(body, q, "etkinlikKodu"));
    const { data } = await supabase.from("activities").select("content").eq("code", code).maybeSingle();
    return json(data?.content?.questions || []);
  }
  if (op === "gununKonusuGetir") return json(null);

  // ============================================================ ÖĞRETMEN: KAYIT ONAYI
  if (op === "kayitOnayla" || op === "kayitReddet") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const s = await studentByName(String(body.ogrenciAdi || ""));
    if (!s) return json({ status: "error", message: "Öğrenci bulunamadı." });
    /* [v5.0] Sadece onay bekleyen kayıt reddedilebilir; böylece verisi olan bir hesap "reddedilip" başkasına devredilemez */
    if (op === "kayitReddet" && s.status !== "pending") return json({ status: "error", message: "Sadece onay bekleyen kayıtlar reddedilebilir." }, 409);
    await supabase.from("students").update({ status: op === "kayitOnayla" ? "approved" : "rejected", updated_at: new Date().toISOString() }).eq("id", s.id);
    if (op === "kayitReddet") await supabase.from("portal_sessions").delete().eq("student_id", s.id);
    await audit(a, op, s.username);
    if (op === "kayitOnayla" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s.email || "").trim())) await kuyrugaEkle({ student_id: s.id, to_email: String(s.email).trim(), kind: "onay", subject: `Kaydınız onaylandı – ${s.username}`,
      html: mailKabugu("Kayıt Onayı", `<p>Sayın Veli,</p><p><b>${hk(s.username)}</b> adına yapılan Diji-Medu İngilizce Portalı kaydı <b>${hk(a.ogretmenAdi || "öğretmen")}</b> tarafından onaylandı. 🎉</p><p>Artık kayıtta belirlenen kullanıcı adı ve şifreyle giriş yapılabilir:</p><p style="text-align:center"><a href="${PORTAL_URL}" style="display:inline-block;background:#7c3aed;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:bold">Portala git</a></p>`) });
    return json({ status: "success" });
  }

  // ============================================================ ENERJİ
  if (op === "gunlukSeriDurumu") {
    if(isDemo(a))return json({ok:false,mesaj:"Demo hesabında günlük hediye kapalı."},403);
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const result = await supabase.rpc('dm_daily_gift', { actor: s.id, claim: false });
    if (result.error) { console.error('daily gift status', result.error); return json({ok:false,mesaj:'Günlük seri şu an yüklenemedi. Tekrar dene.'},503); }
    return json(result.data);
  }
  if (op === "enerjiDurumuGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    let s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    s = await enerjiYenile(s);
    const wallet = await supabase.rpc('dm_energy_v2_status', { p_actor: s.id });
    const paid = wallet.error ? null : wallet.data;
    return json({ enerjiKalan: s.energy ?? 0, enerjiMax: s.energy_max ?? ENERJI_TAVAN, ...dolumBilgi(s),
      ...(paid && (paid.energyMode === true || Number(paid.paidEnergy) > 0) ? { energyMode: paid.energyMode === true, regularEnergy: Number(paid.regularEnergy), paidEnergy: Number(paid.paidEnergy), totalEnergy: Number(paid.regularEnergy) + Number(paid.paidEnergy) } : {}) });
  }
  if (op === "enerjiDegistir") {
    const name = String(body.ogrenci || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    let s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    if(String(body.sebep||'').toLowerCase()==='gunluk' && num(body.fark)>0){
      const reward=await supabase.rpc('dm_daily_energy_bonus',{actor:s.id});
      if(reward.error){console.error('daily energy claim',reward.error);return json({ok:false,mesaj:'Günlük hediye şu an alınamadı. Tekrar dene.'},503);}
      return json(reward.data);
    }
    s = await enerjiYenile(s);
    const hb = body.oyun === "harfbahcesi";
    let hbReason = "";
    if (hb) {
      if (!await release.on("oyun_harfbahcesi")) return json({ok:false,status:"error",mesaj:"Bu oyun şu anda kapalı."},403);
      if (!/^[0-9a-f-]{36}$/i.test(String(body.runId || ""))) return json({ok:false,status:"error",mesaj:"Geçersiz oyun kimliği."},400);
      hbReason = "harfbahcesi:" + body.runId;
      const prior = await supabase.from("energy_transactions").select("id").eq("student_id",s.id).eq("reason",hbReason).limit(1);
      if (prior.error) return json({ok:false,status:"error",mesaj:"Enerji doğrulanamadı."},500);
      if (prior.data?.length) return json({ok:true,status:"success",enerjiKalan:s.energy,enerjiMax:s.energy_max,eklenen:-3});
      if (Number(s.energy) < 3) return json({ok:false,status:"error",mesaj:"Oynamak için 3 enerji gerekli.",enerjiKalan:s.energy},409);
    }
    let fark = Math.trunc(num(body.fark));
    /* [v4.6] Enerji kazanma sebebi sadece bilinen yollardan biri olabilir; bilinmeyen her sebep tek bir "diger" kotasını paylaşır.
       (Önceden her farklı sebep yazısı ayrı kota açıyordu ve enerji sınırsız doldurulabiliyordu.) */
    const IZINLI_SEBEP = ["gunluk", "satin", "ders", "hediye"];
    const sebepHam = String(body.sebep || (bool(body.hediye) ? "hediye" : (fark < 0 ? "oyun" : ""))).toLowerCase().slice(0, 20);
    const sebep = fark > 0 && !IZINLI_SEBEP.includes(sebepHam) ? "diger" : sebepHam;
    const max = energyCapacity(s);
    let tavan = max, mesaj = "";
    /* [v3.6] Öğrenci enerjiyi sadece tanımlı yollardan kazanabilir; her yolun kendi günlük sınırı var */
    if (a.role === "student" && fark > 0) {
      const { data: bugunH } = await supabase.from("energy_transactions").select("change_amount,reason")
        .eq("student_id", s.id).gt("change_amount", 0).gte("created_at", bugunBasi());
      const h = bugunH || [];
      const topla = (r: string) => h.filter((x: any) => x.reason === r).reduce((t: number, x: any) => t + Number(x.change_amount || 0), 0);
      const say = (r: string) => h.filter((x: any) => x.reason === r).length;
      if (sebep === "gunluk") {
        if (say("gunluk") > 0) { fark = 0; mesaj = "Günlük hediyeni bugün zaten aldın."; }
        else { const seri = Number(s.streak || 0); fark = seri > 0 && seri % 7 === 0 ? 10 : 5; tavan = max; }
      } else if (sebep === "satin") {
        /* [v4.8] Enerji paketi artık "ekonomi" işlemiyle alınıyor (altın sunucuda düşülüyor) */
        return json({ ok: false, status: "error", mesaj: "Enerji paketleri yenilendi. Sayfayı yenileyip tekrar dene.", enerjiKalan: s.energy, enerjiMax: max, ...dolumBilgi(s) }, 410);
      } else if (sebep === "ders") {
        return json({ok:false,mesaj:"Ders enerjisi başarılı ilk test kaydında verilir."},403);
      } else if (sebep === "hediye") {
        /* Sandık, seviye bonusu ve düello hediyesi: yalnız bugün doğrulanmış öğrenme etkinliği varsa */
        if (!await bugunOgrendiMi(s.id)) { fark = 0; mesaj = "Hediye enerjisi için önce bugün bir ders ya da oyun tamamla."; }
        else { fark = Math.max(0, Math.min(fark, 5, 15 - topla("hediye"))); tavan = max; }
      } else {
        /* Bilinmeyen nedenle enerji kazanma kapatıldı (istemci beyanı doğrulanamıyordu). */
        fark = 0;
      }
    }
    if (hb) fark = -3;
    if (fark < -25) fark = -25;
    if(fark<0 && Number(s.energy)<Math.abs(fark))return json({ok:false,mesaj:"Bu işlem için yeterli enerji yok.",enerjiKalan:s.energy,enerjiMax:max},409);
    const once = s.energy;
    const next = fark >= 0 ? Math.max(once, Math.min(tavan, once + fark)) : Math.max(0, once + fark);
    const patch: any = { energy: next, updated_at: new Date().toISOString() };
    if (once >= max && next < max) patch.energy_updated_at = new Date().toISOString();   // dolum sayacı harcamayla başlar
    if (hb) {
      const changed = await supabase.from("students").update(patch).eq("id",s.id).eq("energy",once).select("id");
      if (changed.error || !changed.data?.length) return json({ok:false,status:"error",mesaj:"Enerji başka bir işlemde değişti. Tekrar dene."},409);
    } else await supabase.from("students").update(patch).eq("id", s.id);
    if (next !== once) await supabase.from("energy_transactions").insert({ student_id: s.id, change_amount: next - once, balance_after: next, reason: hbReason || sebep || (fark < 0 ? "oyun" : "diger") });
    s.energy = next; if (patch.energy_updated_at) s.energy_updated_at = patch.energy_updated_at;
    return json({ ok: true, status: "success", enerjiKalan: next, enerjiMax: max, eklenen: next - once, mesaj, ...dolumBilgi(s) });
  }

  // ============================================================ LİDERLİK
  if (leaderboardKey[op]) { const deny = await requireStudent(a, String(body.isim || body.ogrenci || "")); if (deny) return deny; return leaderboardSave(op, body, a); }
  if (leaderboardGetKey[op]) { const deny = await requireStudent(a, ""); if (deny) return deny; return leaderboardGet(op, body, q); }

  if (op === "hizliPuanEkle") {
    const name = String(body.ogrenci || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const unique = temizMetin(body.tekBonusAnahtari, 120);
    let amount = num(body.puan);
    // [YAMA 14] Öğrenci kendi ders puanını sınırsız artırabiliyordu: en fazla 1,5 ve tek seferlik anahtar zorunlu
    if (a.role === "student") {
      /* [v4.6] Anahtar bugünün tarihiyle bitmeli ve öğrenci günde toplam en fazla LIDERLIK_BONUS_GUNLUK puan alabilir.
         (Önceden her istekte farklı anahtar yollanarak puan 100'e kadar çıkarılabiliyordu.) */
      const bugun = new Date().toISOString().slice(0, 10);
      if (!unique || !unique.endsWith("_" + bugun)) return json({ status: "error", message: "Geçersiz bonus." }, 400);
      amount = Math.max(0, Math.min(1.5, amount));
      const { data: bugunku } = await supabase.from("points_transactions").select("change_amount").eq("student_id", s.id).like("unique_key", "%" + bugun).gt("change_amount", 0);
      const alinan = (bugunku || []).reduce((t: number, x: any) => t + Number(x.change_amount || 0), 0);
      amount = Math.round(Math.max(0, Math.min(amount, LIDERLIK_BONUS_GUNLUK - alinan)) * 10) / 10;
      if (amount <= 0) return json({ status: "success", verildiMi: false });
    }
    if (unique) {
      const { data: old } = await supabase.from("points_transactions").select("id").eq("student_id", s.id).eq("unique_key", unique).maybeSingle();
      if (old) return json({ status: "success", verildiMi: false });
    }
    const balance = Math.min(100, Number(s.points || 0) + amount);
    await supabase.from("students").update({ points: balance, updated_at: new Date().toISOString() }).eq("id", s.id);
    await supabase.from("points_transactions").insert({ student_id: s.id, change_amount: amount, balance_after: balance, reason: temizMetin(body.sebep, 120), unique_key: unique || null });
    return json({ status: "success", verildiMi: true });
  }

  // ============================================================ OTURUM KAYITLARI
  if (op === "kaydet") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const sure = Math.max(Number(s.total_seconds || 0), num(val(body, q, "toplamsure")));   // süre geriye gitmez
    await supabase.from("students").update({ total_seconds: sure, updated_at: new Date().toISOString() }).eq("id", s.id);
    return json({ status: "success" });
  }
  if (op === "sonGirisGuncelle") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    // The authenticated student identity was already validated in auth().
    // Avoid a redundant students SELECT; keep teacher target lookup unchanged.
    const sid=a?.role==='student'&&a.student_id?a.student_id:(await hedefOgrenci(a,name))?.id;
    if (sid) await supabase.from("students").update({ last_login_at: new Date().toISOString() }).eq("id", sid);
    return json({ status: "success" });
  }
  if (op === "sinifSec") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    // The student session is authoritative; teachers still resolve their scoped target.
    const sid=a?.role==='student'&&a.student_id?a.student_id:(await hedefOgrenci(a,name))?.id;
    if (sid) await supabase.from("students").update({ selected_class: num(val(body, q, "sinif")) }).eq("id", sid);
    return json({ status: "success" });
  }

  // ============================================================ PARKUR İLERLEMESİ
  if (op === "buyuSeviyeIlerlemeGetir" || op === "konusmaSeviyeIlerlemeGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json([]);
    const mode = op.startsWith("buyu") ? "buyu" : "konusma";
    const { data } = await supabase.from("level_completions").select("level_no").eq("student_id", s.id).eq("mode", mode);
    return json([...new Set((data || []).map(x => x.level_no))].sort((x: any, y: any) => x - y));
  }
  // [v3.8] Parkur durağını İLK kez geçen öğrenciye ödül
  if (op === "buyuSeviyeTamamla" || op === "konusmaSeviyeTamamla" || op === "seviyeTamamla") {
    const name = String(val(body, q, "ogrenci") || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const kayit = op === "seviyeTamamla"
      ? { student_id: s.id, mode: "external", class_no: num(val(body, q, "sinif")), unit_no: num(val(body, q, "unite")), level_no: num(val(body, q, "seviye")) }
      : { student_id: s.id, mode: op.startsWith("buyu") ? "buyu" : "konusma", class_no: 0, unit_no: 0, level_no: num(body.seviyeNo) };
    const { data: vardi } = await supabase.from("level_completions").select("student_id").eq("student_id", s.id).eq("mode", kayit.mode)
      .eq("class_no", kayit.class_no).eq("unit_no", kayit.unit_no).eq("level_no", kayit.level_no).limit(1);
    await supabase.from("level_completions").upsert(kayit, { onConflict: "student_id,mode,class_no,unit_no,level_no" });
    let eklenen = 0, enerjiKalan: number | undefined, enerjiMax: number | undefined;
    let stageReward:any={gold:0};
    /* [28 Eki 2026, kullanıcı kararı] Durak hediyesi kaldırıldı: dm_progress_award_stop artık çağrılmaz. */
    if (false && !(vardi && vardi.length) && a.role==='student' && kayit.mode==='buyu') {
      const onceAltin = ekonomiAl((await yoOku(s.id)).y).altin;
      const reward=await supabase.rpc('dm_progress_award_stop',{actor:s.id,stop:kayit.level_no});if(reward.error)throw reward.error;stageReward=reward.data;
      /* [v4.8] Parkur hediyesi altını sunucudaki kayda yazılmadıysa ekle (iki kez eklenmez) */
      const hediye = Math.max(0, Math.floor(num(stageReward?.gold)));
      if (hediye > 0) {
        const sonraAltin = ekonomiAl((await yoOku(s.id)).y).altin;
        if (sonraAltin < onceAltin + hediye) await ekonomiGuncelle(s.id, (y: any) => { y.altin = Math.max(0, Math.floor(num(y.altin))) + (onceAltin + hediye - sonraAltin); return {}; }, false);
      }
    }
    return json({ status: "success", ilkKez: !(vardi && vardi.length), eklenenEnerji: eklenen, enerjiKalan, enerjiMax, ...stageReward });
  }
  if (op === "ilerlemeOzet") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json({ ok: false });
    // [YAMA 16] Dünya haritası { ok, ba:[...], kp:[...] } bekliyordu; sadece ders ilerlemesi dönüyordu
    const { data: lv } = await supabase.from("level_completions").select("mode,level_no").eq("student_id", s.id);
    const { data } = await supabase.from("lesson_progress").select("*").eq("student_id", s.id);
    const liste = (m: string) => [...new Set((lv || []).filter(x => x.mode === m).map(x => x.level_no))].sort((x: any, y: any) => x - y);
    return json({ ok: true, ba: liste("buyu"), kp: liste("konusma"), dersler: data || [], toplam: (data || []).length });
  }

  // ============================================================ DERS ÇALIŞ
  if (op === "dersTestSonucKaydet") {
    const name=String(body.ogrenci||""),deny=await requireStudent(a,name);if(deny)return deny;
    const s=await hedefOgrenci(a,name);if(!s)return bulunamadi();
    // Scores from the browser are never trusted, including basariliMi/dogruSayisi.
    const level=String(body.seviye||"").toUpperCase(),category=String(body.kategori||""),topic=String(body.konuAdi||"");
    const runId=String(body.runId||""),phase=String(body.phase||"first");
    if(!/^[a-zA-Z0-9-]{8,100}$/.test(runId)||!["first","recovery"].includes(phase))return json({ok:false,mesaj:"Dersin yeni başarı sistemini kullanmak için uygulamayı yenile."},409);
    const {data:topicRow,error:topicError}=await supabase.from("lesson_topics").select("content").eq("active",true).eq("level",level).eq("category",category).eq("topic_name",topic).maybeSingle();
    if(topicError)throw topicError;
    if(!topicRow)return json({ok:false,mesaj:"Yayımlanmış ders bulunamadı."},404);
    const source=(topicRow.content||{}).testJSON??(topicRow.content||{}).test;
    let questions:any[];try{questions=Array.isArray(source)?source:JSON.parse(String(source||"[]"));}catch{questions=[];}
    if(questions.length<2||questions.length>40)return json({ok:false,mesaj:"Bu dersin soruları güncellenmeli."},409);
    const submitted=body.answers;
    if(a?.teacher_portal_access_id){
      const graded=gradeStudyQuiz(questions,submitted);if(!graded)return json({ok:false,mesaj:'Tüm cevapları gönder.'},400);
      return json({ok:true,status:'success',rankingOnly:true,firstCorrect:graded.correct,total:questions.length,tier:studyTier(graded.correct,questions.length),xp:0,gold:0,eklenenEnerji:0});
    }
    const {data:existing,error:readError}=await supabase.from("dm_lesson_fair_runs").select("*").eq("student_id",s.id).eq("run_id",runId).maybeSingle();
    if(readError)throw readError;
    if(existing&&(existing.level!==level||existing.category!==category||existing.topic_name!==topic))return json({ok:false,mesaj:"Etkinlik anahtarı başka derse ait."},409);
    let firstCorrect=0,firstWrong:number[]=[],tier=0,passed=false,reviewIndices:number[]=[];
    if(phase==="first"){
      if(existing){
        firstCorrect=Number(existing.first_correct);
        firstWrong=Array.isArray(existing.wrong_indices)?existing.wrong_indices:[];
        tier=existing.passed?(existing.recovered?30:studyTier(firstCorrect,questions.length)):0;
        passed=!!existing.passed;
        if(!passed)reviewIndices=recoveryQuestions(firstWrong);
      }else{
        const graded=gradeStudyQuiz(questions,submitted);
        if(!graded)return json({ok:false,mesaj:"Tüm soruların geçerli cevabını gönder."},400);
        firstCorrect=graded.correct;firstWrong=graded.wrongIndices;tier=studyTier(firstCorrect,questions.length);passed=tier>0;
        reviewIndices=passed?[]:recoveryQuestions(firstWrong);
        const {error:recordError}=await supabase.from("dm_lesson_fair_runs").insert({
          student_id:s.id,run_id:runId,level,category,topic_name:topic,first_correct:firstCorrect,
          question_count:questions.length,wrong_indices:firstWrong,passed,recovered:false
        });if(recordError)throw recordError;
      }
    }else{
      if(!existing||!Array.isArray(existing.wrong_indices))return json({ok:false,mesaj:"Önce normal testi tamamla."},409);
      firstCorrect=Number(existing.first_correct);firstWrong=existing.wrong_indices;
      reviewIndices=recoveryQuestions(firstWrong);
      if(!existing.passed){
        if(reviewIndices.length!==3)return json({ok:false,mesaj:"Pekiştirme soruları bulunamadı."},409);
        const graded=gradeStudyQuiz(questions,submitted,reviewIndices);
        if(!graded)return json({ok:false,mesaj:"Pekiştirme cevapları eksik."},400);
        passed=graded.correct===3;tier=passed?30:0;
        if(passed){const {error:updateError}=await supabase.from("dm_lesson_fair_runs").update({passed:true,recovered:true}).eq("student_id",s.id).eq("run_id",runId).eq("passed",false);if(updateError)throw updateError;}
      }else{
        // A lost network response must not force the student to repeat a saved recovery.
        if(!existing.recovered)return json({ok:false,mesaj:"Bu test zaten tamamlandı."},409);
        passed=true;tier=30;
      }
    }
    if(!passed){
      if(phase==="first"&&!existing){
        const {error:progressError}=await supabase.from("lesson_progress").insert({
          student_id:s.id,level,category,topic_name:topic,test_success:false,
          extra:{fair:true,firstCorrect,total:questions.length,runId}
        });if(progressError)throw progressError;
      }
      return json({ok:true,status:"needs_recovery",firstCorrect,total:questions.length,
        recoveryIndices:reviewIndices,tier:0,mesaj:"Üç soruluk kısa pekiştirme turuyla bu bölümü tamamlayabilirsin."});
    }
    const {error:progressError}=await supabase.from("lesson_progress").insert({
      student_id:s.id,level,category,topic_name:topic,test_success:true,
      extra:{fair:true,firstCorrect,total:questions.length,recovered:phase==="recovery",tier,runId}
    });if(progressError)throw progressError;
    let energy:any={};if(a.role==="student"){
      const {data:er,error:energyError}=await supabase.rpc("dm_progress_lesson_energy",{actor:s.id,cefr:level,category_name:category,topic});
      if(energyError)throw energyError;energy=er||{};
    }
    const {data:award,error:awardError}=await supabase.rpc("dm_lesson_fair_award",{
      actor:s.id,cefr:level,category_name:category,topic,requested_tier:tier,historical:false
    });if(awardError)throw awardError;
    // A passed lesson also completes the teacher's homework for this topic (the old browser hook no longer runs).
    const odevler=a.role==="student"?await completeLessonAssignments(supabase,s,level,category,topic,(await yoneticiler()).ids,Math.round(100*firstCorrect/questions.length)):[];
    return json({ok:true,status:"success",firstCorrect,total:questions.length,tier,recovered:phase==="recovery",
      xp:Number(award?.xp||0),gold:Number(award?.gold||0),yo:award?.yo||null,odevTamamlandi:odevler,...energy});
  }

  // ============================================================ EK VERİ (oyun ilerlemesi)
  if (op === "ekVeriKaydet") {
    const name = String(body.ogrenci || ""), key = temizMetin(body.anahtar, 60); const deny = await requireStudent(a, name); if (deny) return deny;
    /* [v4.6] Sunucunun kendi tuttuğu anahtarlara öğrenci yazamaz */
    if (a?.role === "student" && (key.startsWith('solo_levels_v1_')||key===teacherApplicationKey||reservedStudentKey(key))) return json({ status: "error", message: "Bu veri değiştirilemez." }, 403);
    if (a?.role === "teacher" && encName(name) === "teacher" && key === "yo") {
      let tv: any = null; try { tv = typeof body.deger === "string" ? JSON.parse(body.deger) : body.deger; } catch (_) { tv = null; }
      if (!tv || typeof tv !== "object") return json({ status: "error", message: "Geçersiz veri." }, 400);
      if (JSON.stringify(tv).length > 200000) return json({ status: "error", message: "Veri çok büyük." }, 413);
      const { data: tEski } = await supabase.from("teachers").select("game_data").eq("id", a.teacher_id).maybeSingle();
      const tTaban = num(body._taban, -1);
      if (tEski?.game_data && tTaban >= 0 && num(tEski.game_data.guncelleme) > tTaban) return json({ status: "eski", message: "Bu cihazdaki veri eski; sunucudaki yeniden yükleniyor." }, 409);
      await supabase.from("teachers").update({ game_data: tv, game_data_at: new Date().toISOString() }).eq("id", a.teacher_id);
      return json({ status: "success", yo: tv });
    }
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    let value: any = {}; try { value = typeof body.deger === "string" ? JSON.parse(body.deger) : body.deger; } catch (_) { value = body.deger; }
    if (JSON.stringify(value ?? null).length > 200000) return json({ status: "error", message: "Veri çok büyük." }, 413);
    if(key==='yo'&&a.role==='student'){
      if(!value||typeof value!=='object'||Array.isArray(value))return json({ok:false,mesaj:'Geçersiz ilerleme kaydı.'},400);
      delete value.dmProgressProtocol;
    }
    // [v4.4] Veri koruma: eski ya da boş bir cihaz, sunucudaki daha yeni veriyi ezemez
    if (key === "yo" && value && typeof value === "object") {
      const { data: eski } = await supabase.from("extra_data").select("value").eq("student_id", s.id).eq("key_name", "yo").maybeSingle();
      let e: any = eski?.value || {}; if (typeof e === "string") { try { e = JSON.parse(e); } catch (_) { e = {}; } }
      const taban = num(body._taban, -1);
      /* [18 Kas 2026] Günde ~60-110 kayıt "veri eski" diye reddediliyor, cihaz sunucu kopyasını yeniden yükleyip
         kendi son değişikliklerini kaybediyordu. Sebep: ödül/oyun/düello gibi sunucu işlemleri sürümü (guncelleme)
         ilerletiyor ama cihaz bunu bilmiyor. Artık yalnız BAŞKA BİR CİHAZIN daha yeni kaydı (dmSaveVersion) varsa
         reddedilir. Öğrenci kaydında XP/lig/ekonomi alanları zaten aşağıda sunucu değerleriyle korunduğu için
         (protectStudentState + ekonomiKoru) düşük XP içeren kayıt reddedilmeden düzeltilir. */
      const sonCihazKaydi = num(e.dmSaveVersion, num(e.guncelleme));
      const eskiSurum = taban >= 0 && num(e.guncelleme) > taban && sonCihazKaydi > taban;
      const korunur = a.role === "student";
      const ligGeri = !korunur && e.lig && value.lig && e.lig.hafta && e.lig.hafta === value.lig.hafta && num(value.lig.xp) < num(e.lig.xp);
      const gunGeri = !korunur && e.xpGun && value.xpGun && e.xpGun.tarih && e.xpGun.tarih === value.xpGun.tarih && num(value.xpGun.xp) < num(e.xpGun.xp);
      if (eskiSurum || ligGeri || gunGeri) {
        await audit(a, "eski_veri_reddedildi", s.username, { eskiSurum, ligGeri, gunGeri, gelenAltin: num(value.altin), kayitliAltin: num(e.altin) });
        return json({ status: "eski", message: "Bu cihazdaki veri eski; sunucudaki yeniden yükleniyor." }, 409);
      }
    }
    // [YAMA 18] Hile sınırı: tek kayıtta haftalık XP en fazla +3000. Günlük XP tavanı. [v4.8] Ekonomi alanları sunucuda.
    if (key === "yo" && a.role === "student" && value && typeof value === "object") {
      const { y: e } = await yoOku(s.id);
      const ex: any = e || {};
      if (ex.lig && value.lig && ex.lig.hafta === value.lig.hafta && num(value.lig.xp) > num(ex.lig.xp) + 3000) { value.lig.xp = num(ex.lig.xp) + 3000; await audit(a, "hile_sinir", "lig.xp"); }
      if (ex.lig && value.lig && ex.lig.hafta === value.lig.hafta) {
        const bugun = trBugun();
        const { data: gk } = await supabase.from("extra_data").select("value").eq("student_id", s.id).eq("key_name", "yo_gunluk").maybeSingle();
        const g: any = gk?.value && gk.value.tarih === bugun ? { ...gk.value } : { tarih: bugun, altin: 0, xp: 0 };
        const xpArtis = Math.max(0, num(value.lig.xp) - num(ex.lig.xp));
        if (xpArtis > 0) {
          const izin = Math.max(0, GUNLUK_XP_TAVAN - num(g.xp));
          if (xpArtis > izin) { value.lig.xp = num(ex.lig.xp) + izin; await audit(a, "gunluk_sinir", "lig.xp", { istenen: xpArtis, izin }); }
          g.xp = num(g.xp) + Math.min(xpArtis, izin);
          await supabase.from("extra_data").upsert({ student_id: s.id, key_name: "yo_gunluk", value: g, updated_at: new Date().toISOString() }, { onConflict: "student_id,key_name" });
        }
      }
    }
    if (key === "yo" && a.role === "student" && value && typeof value === "object") {
      /* [v4.8] Ekonomi alanlarını en güncel sunucu kaydına göre düzelt ve arada başka bir yazma olduysa yeniden dene */
      let yazildi = false;
      for (let i = 0; i < 4 && !yazildi; i++) {
        const { y: e2, satir } = await yoOku(s.id);
        value=protectStudentState(value,e2);
        ekonomiKoru(value, e2);
        value.dmSaveVersion = num(value.guncelleme); // son cihaz kaydının sürümü (sunucu ödülleri bunu değiştirmez)
        const simdi = new Date(Math.max(Date.now(),(Date.parse(satir?.updated_at||'')||0)+1)).toISOString();
        const w = satir
          ? await supabase.from("extra_data").update({ value, updated_at: simdi }).eq("student_id", s.id).eq("key_name", "yo").eq("updated_at", satir.updated_at).select("student_id")
          : await supabase.from("extra_data").insert({ student_id: s.id, key_name: "yo", value, updated_at: simdi }).select("student_id");
        yazildi = !w.error && !!w.data?.length;
      }
      if (!yazildi) return json({ status: "error", message: "Kayıt şu anda yapılamadı, birazdan tekrar denenecek." }, 409);
    } else await supabase.from("extra_data").upsert({ student_id: s.id, key_name: key, value, updated_at: new Date().toISOString() }, { onConflict: "student_id,key_name" });
    if (key === "yo" && value && typeof value === "object") {
      const {data: kept}=await supabase.from("extra_data").select("value").eq("student_id",s.id).eq("key_name","yo").maybeSingle();
      if(kept?.value)value=kept.value;
      const patch: any = {};
      if (num(value.altin, -1) >= 0) patch.gold = num(value.altin);
      if (value.lig && typeof value.lig === "object") { const p = (s.profile && typeof s.profile === "object") ? { ...s.profile } : {}; p.lig = { ...(p.lig || {}), xp: num(value.lig.xp), hafta: value.lig.hafta }; patch.profile = p; }
      if (Object.keys(patch).length) await supabase.from("students").update(patch).eq("id", s.id);
    }
    return json({ status: "success", ...(key === "yo" ? { yo: value } : {}) });
  }
  if (op === "ekVeriOzet") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const { data } = await supabase.from("extra_data").select("student_id,key_name");
    return json({ toplam: (data || []).length });
  }

  // ============================================================ BİLDİRİMLER
  if (op === "bildirimlerim") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json({ liste: [] });
    let query = supabase.from("notifications").select("*,sender:students!notifications_sender_student_id_fkey(username)").eq("recipient_student_id", s.id).or("sender_student_id.is.null,type.not.in.(mesaj,hediye,enerji)").order("created_at", { ascending: false }).limit(200);
    if (q.get("tumu") !== "1" && body.tumu !== "1") query = query.is("read_at", null);
    const { data } = await query;
    // [YAMA 19] gönderen alanında kimlik numarası yerine isim
    return json({ liste: (await socialSafety.filterNotifications(data||[],s.id)).filter(publicParticipant).map((x: any) => ({ sat: x.id, tarih: x.created_at, gonderen: x.sender?.username || "", tur: x.type, metin: x.message, okundu: !!x.read_at, duyuruId: x.payload?.duyuruId || null })) });
  }
  if (op === "bildirimOkundu") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const ids = String(val(body, q, "satirlar")).split(",").filter(Boolean);
    if (ids.length) await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("recipient_student_id", s.id).in("id", ids);
    else await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("recipient_student_id", s.id).is("read_at", null);
    return json({ status: "success" });
  }
  if (op === "bildirimGonder") {
    // [YAMA 20] GİRİŞ YAPMADAN herkes, herkes adına bildirim gönderebiliyordu
    const alici = String(val(body, q, "alici")), gonderen = String(val(body, q, "gonderen"));
    const deny = await requireStudent(a, gonderen); if (deny) return deny;
    const sender = await hedefOgrenci(a, gonderen), receiver = await studentByName(alici);
    if (!receiver || !publicParticipant(receiver)) return json({ status: "error" });
    const tur = temizMetin(val(body, q, "tur"), 30);
    if (!["tebrik", "begeni", "takip", "duello", "duelloYanit", "duelloSonuc", "duelloOyun"].includes(tur)) return json({ status: "error", message: "Geçersiz bildirim türü." }, 400);
    if (sender) {
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("sender_student_id", sender.id).gte("created_at", new Date(Date.now() - 3600000).toISOString());
      if ((count || 0) >= 40) return json({ status: "error", message: "Çok fazla bildirim gönderdin, biraz bekle." });
      /* [v5.0] Engellenen öğrenciye bildirim gitmez */
      try { const { data: engel } = await supabase.rpc("dm_blocked", { a: sender.id, b: receiver.id }); if (engel) return json({ status: "success" }); } catch (_) {}
    }
    /* [v5.0] Öğrencinin yazdığı metin kısa tutulur; bağlantılar ve telefon numarası gibi uzun sayılar çıkarılır */
    let metin = temizMetin(val(body, q, "metin"), 300);
    if (a?.role === "student") metin = metin.replace(/(https?:\/\/|www\.)\S+/gi, "").replace(/\S+\.(com|net|org|me|io|tr|ly|gg)\b(\/\S*)?/gi, "").replace(/\d[\d\s-]{4,}\d/g, "").replace(/\s+/g, " ").trim().slice(0, 100);
    await supabase.from("notifications").insert({ recipient_student_id: receiver.id, sender_student_id: sender?.id || null, type: tur, message: metin });
    return json({ status: "success" });
  }

  // ============================================================ DUYURULAR
  if (op === "duyuruGecmisiGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json([]);
    const { data } = await supabase.from("announcement_reads").select("announcement_id,seen_at,announcements(title,message,theme,created_at,target_type)").eq("student_id", s.id).order("seen_at", { ascending: false });
    return json((data || []).filter((x: any) => x.announcements && x.announcements.target_type !== "teachers_only").map((x: any) => ({ announcement_id: x.announcement_id, seen_at: x.seen_at, baslik: x.announcements?.title, mesaj: x.announcements?.message, tema: x.announcements?.theme, tarih: x.announcements?.created_at })));
  }
  if (op === "duyuruGorulduIsaretle") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const announcementId = val(body, q, "duyuruId");
    const notice = await supabase.from("announcements").select("teacher_id,active,target_type,target_list").eq("id", announcementId).maybeSingle();
    if (notice.error) return json({status:"error",message:"Duyuru doğrulanamadı."},503);
    if (!notice.data || !announcementTargets(notice.data,{role:"student",student:s},(await yoneticiler()).ids)) return bulunamadi();
    const receipt = await supabase.from("announcement_reads").upsert({ announcement_id: announcementId, student_id: s.id }, { onConflict: "announcement_id,student_id" });
    if (receipt.error) return json({status:"error",message:"Okunma bilgisi kaydedilemedi."},503);
    return json({ status: "success" });
  }
  // ============================================================ ETKİNLİK / VİDEO
  if (op === "etkinlikleriGetir") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json([]);
    const { data } = await supabase.from("student_activities").select("*,activities(*)").eq("student_id", s.id).order("assigned_at", { ascending: false });
    return json((data || []).map((x: any) => ({ atandi: x.assigned_at || null, etkinlikKodu: x.activities?.code, gorunenAd: x.activities?.display_name, kategori: x.activities?.category, disLink: x.activities?.external_link, ogretmenYorumu: x.activities?.teacher_comment, siraNo: x.activities?.content?.siraNo, satirIndex: x.activities?.content?._sourceRow || x.activities?.content?.siraNo, yapildiMi: x.status === "completed", atanmaTarihi: x.assigned_at, ...(x.activities?.content || {}) })));
  }
  if (op === "etkinlikYapildiIsaretle") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const idx = num(val(body, q, "satirIndex"));
    const { data: acts } = await supabase.from("activities").select("id,content").eq("active", true);
    const act = (acts || []).find((x: any) => Number(x.content?._sourceRow || x.content?.siraNo) === idx);
    // [YAMA 22] tabloda (student_id, activity_id) benzersizliği yok; upsert sessizce hata veriyordu
    if (act) {
      const { data: var_ } = await supabase.from("student_activities").select("id").eq("student_id", s.id).eq("activity_id", act.id).limit(1);
      if (var_ && var_.length) await supabase.from("student_activities").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", var_[0].id);
      else await supabase.from("student_activities").insert({ student_id: s.id, activity_id: act.id, status: "completed", completed_at: new Date().toISOString() });
    }
    return json({ status: "success" });
  }
  if (op === "etkinlikAta" || op === "disLinkEtkinlikAta") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const code = String(body.etkinlikKodu || ("external_" + Date.now()));
    let activity: any = null;
    if (op === "disLinkEtkinlikAta") {
      /* [v5.0] Link sadece https olabilir; yönetici olmayan öğretmen başkasının etkinliğini değiştiremez */
      const link = String(body.disLink || "").trim();
      let u: URL | null = null; try { u = new URL(link); } catch (_) { u = null; }
      if (!u || u.protocol !== "https:") return json({ status: "error", message: "Link https:// ile başlayan geçerli bir adres olmalı." }, 400);
      if (!a.yonetici) {
        const { data: varOlan } = await supabase.from("activities").select("id").eq("code", code).limit(1);
        if (varOlan && varOlan.length) return json({ status: "error", message: "Bu etkinlik kodu kullanılıyor. Yeni bir kod ile tekrar dene." }, 409);
      }
      // [YAMA 23] var olmayan sütunlarla upsert ediliyordu; dış link hiç atanamıyordu
      const r = await supabase.from("activities").upsert({ code, display_name: temizMetin(body.gorunenAd, 120) || code, category: temizMetin(body.kategori, 60), external_link: link, teacher_comment: temizMetin(body.ogretmenYorumu, 500) }, { onConflict: "code" }).select().single();
      activity = r.data;
    } else {
      activity = (await supabase.from("activities").select("*").eq("code", code).maybeSingle()).data;
    }
    if (!activity) return json({ status: "error", message: "Etkinlik bulunamadı." });
    let n = 0;
    for (const name of arr(body.ogrenciAdiListesi)) {
      const s = await studentByName(String(name)); if (!s) continue;
      await supabase.from("student_activities").insert({ student_id: s.id, activity_id: activity.id, assigned_by: a.teacher_id, status: "assigned" }); n++;
    }
    return json({ status: "success", atanan: n });
  }
  if (op === "videoIzlendiIsaretle") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    const v = (await supabase.from("videos").select("id").eq("external_row_index", num(val(body, q, "satirIndex"))).maybeSingle()).data;
    if (v) await supabase.from("student_videos").upsert({ student_id: s.id, video_id: v.id, watched_at: new Date().toISOString() }, { onConflict: "student_id,video_id" });
    return json({ status: "success" });
  }
  if (op === "videoOgrenciEkle") {
    const deny = await requireTeacher(a); if (deny) return deny;
    for (const name of arr(body.ogrenciAdiListesi)) { const s = await studentByName(String(name)); if (!s) continue; for (const idx of arr(body.satirIndexListesi)) { const v = (await supabase.from("videos").select("id").eq("external_row_index", num(idx)).maybeSingle()).data; if (v) await supabase.from("student_videos").upsert({ student_id: s.id, video_id: v.id }, { onConflict: "student_id,video_id" }); } }
    return json({ status: "success" });
  }

  // ============================================================ OKUMA
  if (op === "okumaHiziKaydet") {
    const name = String(body.ogrenci || ""); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    await supabase.from("reading_results").insert({ student_id: s.id, class_label: temizMetin(body.sinif, 20), words_read: Math.max(0, num(body.okunanKelime)), duration_seconds: Math.max(0, num(body.gecenSure)), wpm: Math.max(0, Math.min(400, num(body.wpm))), text_title: temizMetin(body.metinBasligi, 120) });
    return json({ status: "success" });
  }

  // ============================================================ ÖĞRETMEN: RAPOR
  if (op === "raporMail") {
    const deny = await requireTeacher(a); if (deny) return deny;
    const metin = String(body.metin || ""), tel = String(body.telefon || "").replace(/\D/g, "").slice(-10);
    const { data: st } = await ogrFiltre(memberStudents(supabase.from("students").select("id,username,phone,email")).eq("status", "approved"));
    let s: any = (st || []).find((x: any) => String(body.ogrenci || "") && encName(x.username) === encName(body.ogrenci));
    if (!s && tel.length === 10) s = (st || []).find((x: any) => String(x.phone || "").replace(/\D/g, "").slice(-10) === tel);
    if (!s) { const k = metin.toLocaleLowerCase("tr"); s = (st || []).filter((x: any) => x.username && x.username.length > 2 && k.includes(String(x.username).toLocaleLowerCase("tr"))).sort((x: any, y: any) => y.username.length - x.username.length)[0]; }
    if (!s) return json({ ok: false, mesaj: "Raporun öğrencisi bulunamadı" });
    if (!epostaGecerli(s.email)) return json({ ok: false, mesaj: s.username + " için veli e-postası kayıtlı değil", ogrenci: s.username });
    const html = mailKabugu("Gelişim Raporu", metniHtmlYap(metin));
    const on = new Date(Date.now() - 15 * 60000).toISOString();
    const { data: bekleyen } = await supabase.from("mail_queue").select("id").eq("student_id", s.id).eq("kind", "rapor").is("sent_at", null).gte("created_at", on).order("id", { ascending: false }).limit(1);
    if (bekleyen && bekleyen.length) await supabase.from("mail_queue").update({ html, text_body: metin, send_after: new Date().toISOString() }).eq("id", bekleyen[0].id);
    else await kuyrugaEkle({ student_id: s.id, to_email: String(s.email).trim(), kind: "rapor", subject: `Diji-Medu İngilizce Gelişim Raporu – ${s.username}`, html, text_body: metin });
    await audit(a, "raporMail", s.username, { uzunluk: metin.length });
    return json({ ok: true, status: "success", ogrenci: s.username, email: String(s.email).trim(), mesaj: "Rapor e-posta kuyruğunda, birkaç dakika içinde gider." });
  }
  if (op === "planTikGuncelle") {
    // [YAMA 25] Yıllık plan öğretmen işidir; öğrenci kendi planını işaretleyebiliyordu
    const deny = await requireTeacher(a); if (deny) return deny;
    const s = await studentByName(String(val(body, q, "ogrenci"))); if (!s) return bulunamadi();
    const code = String(val(body, q, "plankodu")); const week = num(val(body, q, "hafta"));
    let plan = (await supabase.from("annual_plans").select("*").eq("plan_code", code).maybeSingle()).data;
    if (!plan) plan = (await supabase.from("annual_plans").insert({ plan_code: code, title: code, total_weeks: week, plan_data: [] }).select().single()).data;
    await supabase.from("student_plan_progress").upsert({ student_id: s.id, plan_id: plan.id, week_no: week, completed: bool(val(body, q, "isaretli")), updated_at: new Date().toISOString() }, { onConflict: "student_id,plan_id,week_no" });
    return json({ status: "success" });
  }
  if (op === "ozellikIzniKaydet") {
    const deny = await requireTeacher(a); if (deny) return deny;
    if (yoneticiOlmayan(a)) {   /* sınıf/şube geneli izinler herkesi etkiler: sadece yönetici; öğretmen kendi öğrencisine özel izin verebilir */
      if (String(body.hedefTipi) !== "ogrenci") return json({ status: "error", message: "Sınıf ve şube geneli izinleri sadece yönetici değiştirebilir. Öğrencine özel izin verebilirsin." }, 403);
      if (!(await studentByName(String(body.hedefDegeri || "")))) return json({ status: "error", message: "Bu öğrenci sana kayıtlı değil." }, 403);
    }
    await supabase.from("feature_flags").upsert({ code: body.ozellikKodu, name: body.ozellikKodu, target_type: body.hedefTipi, target_value: body.hedefDegeri || "", enabled: bool(body.durum), updated_at: new Date().toISOString() }, { onConflict: "code,target_type,target_value" });
    return json({ status: "success" });
  }

  // ============================================================ DÜELLO
  if (op === "duellolarim") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return json({ liste: [] });
    const { data } = await supabase.from("duels").select("*,sender:students!duels_sender_student_id_fkey(username),receiver:students!duels_receiver_student_id_fkey(username)").or("sender_student_id.eq." + s.id + ",receiver_student_id.eq." + s.id).order("created_at", { ascending: false }).limit(50);
    return json({ liste: (data || []).filter(publicParticipant).map((x: any) => ({ id: x.id, gonderen: x.sender?.username || "", alici: x.receiver?.username || "", durum: x.status === "accepted" ? "kabul" : x.status === "rejected" ? "red" : "bekliyor", oyun: x.sender_payload?.oyun || "", kazanan: x.receiver_payload?.kazanan || x.sender_payload?.kazanan || "", benPuan: x.sender_payload?.benPuan ?? null, rakipPuan: x.sender_payload?.rakipPuan ?? null, kalanDk: Math.max(0, 1440 - Math.round((Date.now() - new Date(x.created_at).getTime()) / 60000)) })) });
  }
  if (op === "duelloYanit") {
    const name = String(val(body, q, "ogrenci")); const deny = await requireStudent(a, name); if (deny) return deny;
    const s = await hedefOgrenci(a, name); if (!s) return bulunamadi();
    await supabase.from("duels").update({ status: bool(val(body, q, "kabul")) ? "accepted" : "rejected", responded_at: new Date().toISOString() }).eq("id", val(body, q, "id")).eq("receiver_student_id", s.id); return json({ status: "success" });
  }

  // ============================================================ SINIF İÇİ PUAN
  if (op === "sinifIciGeriAl") {
    const deny = await requireTeacher(a); if (deny) return deny;
    // [YAMA 27] .eq("undone_at", null) hiçbir satırla eşleşmez; geri alma hiç çalışmıyordu
    const ts = String(body.zamanDamgasi || "");
    const { data: action } = await supabase.from("class_point_actions").select("*").eq("action_at", ts).is("undone_at", null).maybeSingle();
    if (!action) return json({ status: "error", message: "Geri alınacak işlem bulunamadı." });
    if (yoneticiOlmayan(a) && action.teacher_id !== a.teacher_id) return json({ status: "error", message: "Bu işlem başka bir öğretmene ait." }, 403);
    for (const name of arr(action.student_ids)) { const s = await studentByName(String(name)); if (s) await supabase.from("students").update({ points: Math.max(0, Number(s.points || 0) - Number(action.change_amount || 0)) }).eq("id", s.id); }
    await supabase.from("class_point_actions").update({ undone_at: new Date().toISOString() }).eq("id", action.id);
    return json({ status: "success" });
  }

  return json({ status: "error", message: "Bilinmeyen işlem: " + op }, 404);
}

Deno.serve(async (req) => {
  try {
    const spare = req.method === "POST" ? req.clone() : null;
    const res = await handle(req);
    const a = authSeen.get(req);
    if (tamYetkiliOgretmen(a) && (res.status === 401 || res.status === 403)) {
      const d = await res.clone().json().catch(() => null);
      if (d && OGRENCI_GEREKLI.test(String(d.mesaj || d.message || ""))) {
        return await handle(spare || new Request(req.url, { method: req.method, headers: req.headers }),
          { ...a, role: "student", student_id: DEMO_ID, teacherProxy: true });
      }
    }
    /* [Kota 27 Eki 2026] Reddedilen tekrarlı istekleri bulmak için: yalnız 403/409'da tek satır iz (içerik/kimlik yok). */
    if (res.status === 403 || res.status === 409) {
      try {
        const op = req.method === "POST" && spare ? String((await spare.clone().json().catch(() => ({})))?.islem || "") : String(new URL(req.url).searchParams.get("islem") || "");
        const d = await res.clone().json().catch(() => null);
        console.warn("kota-red", res.status, op || "KOK", a?.role || "anon", a?.teacher_portal_access_id ? "sinif" : "-", String(d?.hata || d?.mesaj || d?.message || "").slice(0, 50));
      } catch (_) {}
    }
    return res;
  }
  catch (e) {
    if (e instanceof LoginDatabaseError) {
      return json({ok:false,status:"error",hata:"giris_hizmeti",mesaj:e.message,message:e.message},503);
    }
    if (e instanceof PasswordPolicyError) return json({ok:false,status:"error",mesaj:e.message,message:e.message},e.status);
    console.error(e);
    return json({ status: "error", ok: false, mesaj: "Sunucu hatası, tekrar dene.", message: "Sunucu hatası" }, 500);
}
});

// ---- papi-cards-api.ts (tek dosya deploy için içe alındı)
// This module only reads words and writes separate self-assessment records.
// It never calls game rewards, feed events, energy, goals, XP or gold APIs.
function papiCardsAPI(db:any,json:any){
 return {async handle(op:string,body:any,q:URLSearchParams,a:any,method:string){
  if(!['papiKartSonucKaydet','papiKartSiralamaGetir'].includes(op))return null;
  if(!a||!['student','teacher'].includes(a.role)||!(a.student_id||a.teacher_id))return json({ok:false,hata:'oturum',mesaj:'Sonuç kaydı ve sıralama için giriş yapmalısın.'},401);
  const cls=Number(body.sinif??q.get('sinif')),unit=Number(body.unite??q.get('unite'));
  if(!Number.isInteger(cls)||cls<1||cls>12||!Number.isInteger(unit)||unit<1||unit>100)return json({ok:false,mesaj:'Geçersiz sınıf veya ünite.'},400);
  if(op==='papiKartSiralamaGetir'){
   const {data,error}=await db.from('papi_card_results').select('owner_key,display_name,score,known_count,review_count,total,created_at').eq('class_no',cls).eq('unit_no',unit).order('score',{ascending:false}).order('created_at',{ascending:true}).limit(2000);
   if(error)return json({ok:false,mesaj:'Sıralama yüklenemedi.'},503);
   const seen=new Set();const liste=(data||[]).filter((r:any)=>{const k=r.owner_key;if(seen.has(k))return false;seen.add(k);return true;}).slice(0,100).map((r:any)=>({isim:r.display_name,puan:r.score,biliyorum:r.known_count,tekrar:r.review_count,toplam:r.total,tarih:r.created_at}));
   return json({ok:true,liste});
  }
  if(method!=='POST')return json({ok:false,mesaj:'POST gerekli.'},405);
  const total=Number(body.toplam),known=Number(body.biliyorum),review=Number(body.tekrar),seconds=Number(body.suresaniye),run=String(body.runId||'');
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(run)||!Number.isInteger(total)||total<1||total>2000||!Number.isInteger(known)||known<0||known>total||!Number.isInteger(review)||review!==total-known||!Number.isInteger(seconds)||seconds<0||seconds>604800)return json({ok:false,mesaj:'Geçersiz kart sonucu.'},400);
  const name=String(body.isim||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40)||'İsimsiz öğrenci';
  // Display aliases never determine authorization or the account receiving the record.
  const owner=a.role==='student'?'s:'+a.student_id:'t:'+a.teacher_id+':'+name.toLocaleLowerCase('tr');
  const prior=await db.from('papi_card_results').select('display_name,score').eq('owner_key',owner).eq('run_id',run).limit(1);
  if(prior.error)return json({ok:false,mesaj:'Kayıt doğrulanamadı.'},503);
  if(prior.data?.length)return json({ok:true,isim:prior.data[0].display_name,puan:prior.data[0].score});
  const bank=await db.from(a?.teacher_portal_access_id&&cls===7?'teacher_grade7_word_bank':'word_bank').select('english,turkish').eq('active',true).eq('class_no',cls).eq('unit_no',unit).limit(2001);
  if(bank.error)return json({ok:false,mesaj:'Kelime destesi doğrulanamadı.'},503);
  const count=new Set((bank.data||[]).filter((r:any)=>String(r.english||'').trim()&&String(r.turkish||'').trim()).map((r:any)=>String(r.english).trim().toLocaleLowerCase('en'))).size;
  // Older clients still submit the full unit. New clients explicitly submit a capped round.
  const expectedTotal=body.turBoyutu===12?Math.min(12,count):count;
  if(expectedTotal!==total)return json({ok:false,mesaj:'Kelime destesi değişmiş. Üniteyi yeniden açıp çalış.'},409);
  const score=Math.round(known/total*100);
  const {error}=await db.from('papi_card_results').upsert({owner_key:owner,run_id:run,student_id:a.role==='student'?a.student_id:null,teacher_id:a.role==='teacher'?a.teacher_id:null,display_name:name,class_no:cls,unit_no:unit,total,known_count:known,review_count:review,score,duration_seconds:seconds},{onConflict:'owner_key,run_id',ignoreDuplicates:true});
  if(error)return json({ok:false,mesaj:'Sonuç kaydedilemedi. Tekrar dene.'},503);
  return json({ok:true,isim:name,puan:score});
 }};
}

// ---- my-world-api.ts (tek dosya deploy için içe alındı)
/* Benim Dünyam · öğrencinin kendi istatistikleri.
   Oyun skorları, tamamlanan konular ve parkur durakları gün gün özetlenir.
   Sadece öğrenci oturumunda, sadece kendi verisi için çalışır. */
function myWorldAPI(db: any, json: any) {
  const cache = new Map<string, { at: number, body: any }>();
  const gun = (v: any) => {
    if (!v) return '';
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
  };
  async function hepsi(sorgu: () => any, sinir = 6000) {
    const out: any[] = [];
    for (let i = 0; i < sinir; i += 1000) {
      const { data, error } = await sorgu().range(i, i + 999);
      if (error) throw error;
      out.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    return out;
  }
  async function ozet(id: string) {
    const bas = new Date(Date.now() - 366 * 864e5).toISOString();
    const [oyunlar, dersler, duraklar] = await Promise.all([
      hepsi(() => db.from('game_scores').select('game_key,correct_count,wrong_count,played_on').eq('student_id', id).gte('played_on', bas.slice(0, 10)).order('played_on', { ascending: true })),
      hepsi(() => db.from('lesson_progress').select('completed_at').eq('student_id', id).eq('test_success', true).gte('completed_at', bas)),
      hepsi(() => db.from('level_completions').select('completed_at').eq('student_id', id).gte('completed_at', bas)),
    ]);
    const gunler: Record<string, { o: number, d: number, y: number, m: number, l: number, p: number }> = {};
    const al = (g: string) => (gunler[g] ||= { o: 0, d: 0, y: 0, m: 0, l: 0, p: 0 });
    const oyunTur: Record<string, { o: number, d: number }> = {};
    for (const r of oyunlar) {
      const g = gun(r.played_on); if (!g) continue;
      const d = Math.max(0, Number(r.correct_count) || 0), y = Math.max(0, Number(r.wrong_count) || 0), x = al(g);
      x.o++; x.d += d; x.y += y; if (d > 0 && y === 0) x.m++;
      const k = String(r.game_key || '').slice(0, 40); if (k) { const t = (oyunTur[k] ||= { o: 0, d: 0 }); t.o++; t.d += d; }
    }
    for (const r of dersler) { const g = gun(r.completed_at); if (g) al(g).l++; }
    for (const r of duraklar) { const g = gun(r.completed_at); if (g) al(g).p++; }
    return { ok: true, bugun: gun(new Date().toISOString()), gunler, oyunTur };
  }
  return {
    async handle(op: string, _body: any, _q: any, a: any) {
      if (op !== 'benimIstatistik') return null;
      if (!a) return json({ ok: false, hata: 'oturum', mesaj: 'Oturum gerekli.' }, 401);
      if (a.role !== 'student' || !a.student_id) return json({ ok: false, hata: 'yetki', mesaj: 'Bu ekran öğrenciler içindir.' }, 403);
      const c = cache.get(a.student_id);
      if (c && Date.now() - c.at < 60000) return json(c.body);
      try {
        const body = await ozet(a.student_id);
        if (cache.size > 5000) cache.clear();
        cache.set(a.student_id, { at: Date.now(), body });
        return json(body);
      } catch (e) {
        console.error('benimIstatistik', e);
        return json({ ok: false, mesaj: 'İstatistikler şu an alınamadı.' }, 500);
      }
    },
    invalidate(id: string) { cache.delete(id); },
  };
}
