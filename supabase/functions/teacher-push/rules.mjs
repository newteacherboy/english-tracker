// Bildirim gönderimi için saf yardımcılar (Deno ve Node testleri ortak).
export function cleanText(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
export function validToken(t) {
  return typeof t === 'string' && t.length >= 20 && t.length <= 4096 && /^[A-Za-z0-9_:\-.]+$/.test(t);
}
// FCM HTTP v1 mesajı. Uygulama içi yönlendirme için yalnız izinli sekme adları.
const TABS = ['duello', 'parkur', 'oyunlar', 'magaza', 'derscalis', 'arkadaslar', 'profil', 'gorev', 'annual-plans'];
/** @param {string} token @param {{title: string, body: string, tab?: string, ttl?: number, duelId?: string, assignmentId?: string}} options */
export function fcmMessage(token, { title, body, tab, ttl, duelId, assignmentId }) {
  const data = { kaynak: 'dm' };
  if (TABS.includes(tab)) data.tab = tab;
  if (tab === 'duello' && duelId) data.duelId = duelId;
  if (tab === 'gorev' && /^\d+$/.test(assignmentId || '')) data.assignmentId = String(assignmentId);
  return { message: { token, notification: { title, body }, data, android: { priority: ttl ? 'high' : 'normal', ...(ttl ? { ttl: ttl + 's' } : {}), notification: { channel_id: 'genel', icon: 'ic_stat_dm', color: '#0F8B7D' } } } };
}
// Jeton artık geçersizse (uygulama silinmiş vb.) kayıttan çıkarılmalı.
export function deadToken(status, json) {
  const code = json?.error?.details?.find?.(d => d.errorCode)?.errorCode || json?.error?.status;
  return status === 404 || code === 'UNREGISTERED' || (status === 400 && code === 'INVALID_ARGUMENT');
}

// iPhone (APNs, doğrudan Apple). Jeton cihazın 64 haneli onaltılık APNs jetonudur.
export const IOS_TOPIC = 'com.dijimedu.ingilizce';
/** @param {{title: string, body: string, tab?: string, duelId?: string, assignmentId?: string}} options */
export function apnsMessage({ title, body, tab, duelId, assignmentId }) {
  const m = { aps: { alert: { title, body }, sound: 'default' }, kaynak: 'dm' };
  if (TABS.includes(tab)) m.tab = tab;
  if (tab === 'duello' && duelId) m.duelId = duelId;
  if (tab === 'gorev' && /^\d+$/.test(assignmentId || '')) m.assignmentId = String(assignmentId);
  return m;
}
export function apnsDead(status, json) {
  return status === 410 || (status === 400 && ['BadDeviceToken', 'DeviceTokenNotForTopic', 'Unregistered'].includes(json?.reason));
}
