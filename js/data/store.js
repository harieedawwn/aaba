/* store.js: the ONLY data access point for views. Adapters: adapter.local.js | adapter.firebase.js (P5).
 * Methods (15):
 *  init()                         -> loads adapter, sets session, returns it
 *  on(col, cb, opts)              -> unsubscribe. cols: config (object), groups, students, rules, cycles (dormant),
 *                                    members, invites (arrays of {id,...}). NOT entries (see week API below).
 *  addEntry({groupId,studentId,ruleId,qty,note}) -> entry   (snapshots rule, sets status per role)
 *  addEntries([...]) -> entries   (multi-student Ghi điểm, one batch)
 *  voidEntry(id, reason)          approveEntry(id)
 *  saveDoc(col, id|null, data)    -> id (merge)        deleteDoc(col, id)
 *  onWeek(cb)                     -> unsubscribe. realtime CURRENT week, auto rollover. cb({entries, weekStart})
 *  weekEntries(startMs,{fresh})   -> {entries, truncated} one-time, cached (memory + localStorage aaba.wk.<key>)
 *  invalidateWeek(key)            pendingEntries(cb) / studentEntries(id, cb) -> unsubscribe, realtime
 *  stats()                        -> {docs} docs delivered by the server this session
 *  createInvite(inv) -> code      revokeInvite(code)   joinWithCode(code)   claimStudent(studentId)
 *  attendWatch(date,ses,cb) attendRange(a,b) attendSet(date,ses,sid,mark|null) attendDone(date,ses)  (Điểm danh, attendstore.js)
 *  exportConfig({withEntries})    importConfig(obj, 'merge'|'replace')      signOut()
 */
import { BACKEND, APP_VERSION } from '../config.js';
import { getSession, setSession, can, role, clearGate } from '../session.js';
import { bind, reconcile } from './weekstore.js';
import { bind as bindEntries } from './entrystore.js';
import { bind as bindAttend } from './attendstore.js';
import { baseOf } from '../scoring.js';
let A;
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALPHA[b % ALPHA.length]).join('');
const need = (ok, msg = 'Bạn không có quyền làm việc này') => { if (!ok) throw new Error(msg); };

export async function init() {
  A = BACKEND === 'firebase' ? await import('./adapter.firebase.js') : await import('./adapter.local.js');
  bind(A); bindEntries(A); bindAttend(A);
  let { session } = await A.init();
  if (session?.role === 'guest') session = await guestInit(session);
  setSession(session);
  reconcile();
  return session;
}
// Guest: picked student lives only in localStorage (no Firestore write). Guest loses access when openView turns off.
const PK = 'aaba.me';
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsDel = k => { try { localStorage.removeItem(k); } catch {} };
async function guestInit(s) {
  const kick = () => { stop?.(); setSession(null); };
  // only while still a guest: after joinWithCode (no reload) the member must not be kicked by openView turning off
  const stop = on('config', c => { if (getSession()?.role === 'guest' && c.openView !== true) kick(); }, { onDenied: () => getSession()?.role === 'guest' && kick() });
  const id = lsGet(PK);
  if (!id) return s;
  const st = await A.get('students', id).catch(() => null);
  if (!st) { lsDel(PK); return s; }
  return { ...s, studentId: id, groupId: st.groupId, titleId: st.titleId, name: st.name };
}
export async function pickStudent(id) {
  const s = getSession();
  need(s && s.role === 'guest');
  lsDel('aaba.seen');
  if (!id) { lsDel(PK); return setSession({ uid: s.uid, role: 'guest', name: 'Khách', studentId: null, groupId: null, titleId: null }); }
  const st = await A.get('students', id);
  need(st, 'Không tìm thấy học sinh');
  try { localStorage.setItem(PK, id); } catch {}
  setSession({ ...s, studentId: id, groupId: st.groupId, titleId: st.titleId, name: st.name });
}
// Đăng xuất học sinh chỉ-chọn-tên: xoá tên + cờ cổng trên máy (không ghi Firestore).
export async function leaveGuest() {
  const s = getSession();
  need(s && s.role === 'guest');
  lsDel(PK); lsDel('aaba.seen'); clearGate();
  setSession({ uid: s.uid, role: 'guest', name: 'Khách', studentId: null, groupId: null, titleId: null });
}
// ONE shared adapter listener per collection, ref-counted.: stops when the last subscriber leaves.
const hub = new Map();
const share = (col, d) => (Array.isArray(d) ? d.slice()
  : col === 'config' && d ? { className: '', school: '', cycleWeeks: 4, currentCycleId: null, ...d, categories: d.categories || [], titles: d.titles || [] } : d);
export function on(col, cb, opts = {}) {
  if (col === 'entries') throw new Error('on(entries) was removed: use onWeek / weekEntries / pendingEntries / studentEntries');
  const o = {};
  const key = col;
  let g = hub.get(key);
  if (!g) {
    g = { cbs: new Set(), den: new Set(), has: false, last: null, stop: null };
    hub.set(key, g);
    const me = g;
    me.stop = A.watch(col, d => { me.has = true; me.last = d; [...me.cbs].forEach(f => f(share(col, d))); }, { ...o, onDenied: () => { if (hub.get(key) === me) hub.delete(key); [...me.den].forEach(f => f()); } });
  }
  g.cbs.add(cb);
  if (opts.onDenied) g.den.add(opts.onDenied);
  if (g.has) { const d = g.last; queueMicrotask(() => g.cbs.has(cb) && cb(share(col, d))); }
  return () => {
    if (!g.cbs.delete(cb)) return;
    if (opts.onDenied) g.den.delete(opts.onDenied);
    if (!g.cbs.size) { g.stop?.(); if (hub.get(key) === g) hub.delete(key); }
  };
}
export { pendingEntries, studentEntries, onWeek, weekEntries, invalidateWeek, stats, entryState, entryError, onOutbox, retryEntry, dismissEntry } from './weekstore.js';
export { attendWatch, attendRange, attendSet, attendDone } from './attendstore.js';
export { newEntryId, addEntry, addEntries, editEntry, ruleUsable, purgeEntries, voidEntry, approveEntry } from './entrystore.js';
export async function saveDoc(col, id, data) {
  need(can('edit'));
  data = { ...data };
  if (typeof data.name === 'string') data.name = data.name.trim().slice(0, 80);
  if (typeof data.note === 'string') data.note = data.note.trim().slice(0, 500);
  id = col === 'config' ? 'main' : id || col[0] + '_' + Date.now().toString(36) + rand(3);
  await A.set(col, id, data, { merge: true });
  return id;
}
export async function deleteDoc(col, id) { need(can('edit')); await A.remove(col, id); }
export async function createInvite(inv) {
  need(can('createInvite', { role: inv.role }));
  const code = rand(20);
  await A.set('invites', code, { role: inv.role, label: inv.label || '', studentId: inv.studentId || null,
    groupId: inv.groupId || null, titleId: inv.titleId || null, active: true, createdBy: getSession().uid, at: Date.now() });
  return code;
}
export async function revokeInvite(code) {
  const inv = await A.get('invites', code);
  need(inv && can('createInvite', { role: inv.role }));
  await A.set('invites', code, { active: false }, { merge: true });
  for (const m of await A.list('members')) if (m.inviteId === code) await A.remove('members', m.id);
}
export async function joinWithCode(code) {
  const inv = await A.get('invites', String(code).trim());
  need(inv && inv.active, 'Mã không hợp lệ hoặc đã bị thu hồi');
  const uid = await A.uid();
  const m = { role: inv.role, inviteId: String(code).trim(), studentId: inv.studentId ?? null, groupId: inv.groupId ?? null,
    titleId: inv.titleId ?? null, name: inv.label || '', at: Date.now() };
  await A.set('members', uid, m);
  A.remember?.(uid, m.role);
  setSession({ uid, ...m });
  return m;
}
export async function claimStudent(studentId) {
  const s = getSession();
  need(s && s.role === 'student' && !s.studentId);
  const st = await A.get('students', studentId);
  need(st, 'Không tìm thấy học sinh');
  const patch = { studentId, groupId: st.groupId, titleId: st.titleId, name: st.name };
  await A.set('members', s.uid, patch, { merge: true });
  setSession({ ...s, ...patch });
}
const COLS = ['groups', 'students', 'rules', 'cycles', 'entries'];
const byId = a => Object.fromEntries(a.map(({ id, ...d }) => [id, d]));
// Config export: never invite codes (labels+roles only), never entries unless withEntries (full backup).
export async function exportConfig({ withEntries = false } = {}) {
  need(can('dev'));
  const cfg0 = await A.get('config', 'main'), config = { ...cfg0, baseScore: baseOf(cfg0) }, out = { v: 1, app: 'aaba', appVersion: APP_VERSION, exportedAt: new Date().toISOString(), config, titles: config.titles || [] };
  for (const c of COLS.filter(c => c !== 'entries' || withEntries)) out[c] = byId(await A.list(c));
  if (withEntries) out.attendance = byId(await A.list('attendance')); // Điểm danh: one doc per day (dev-only backup)
  out.invites = (await A.list('invites')).map(({ label, role, active, groupId, studentId, titleId }) => ({ label, role, active, groupId, studentId, titleId }));
  const per = {};
  Object.values(out.students).forEach(s => { per[s.groupId] = (per[s.groupId] || 0) + 1; });
  out.memberCounts = per;
  out.counts = { groups: Object.keys(out.groups).length, students: Object.keys(out.students).length, rules: Object.keys(out.rules).length, invites: out.invites.length };
  return out;
}
// mode 'replace' clears every collection present in obj first (and replaces config). Invites/members are never imported.
export async function importConfig(obj, mode = 'merge') {
  need(can('dev'));
  need(obj && obj.v === 1, 'File không đúng định dạng aaba');
  delete obj.duty; // tolerated: old exports may still carry a 'duty' key; silently ignored
  if (obj.config && !(typeof obj.config.baseScore === 'number' && Number.isFinite(obj.config.baseScore))) { obj.config = { ...obj.config }; delete obj.config.baseScore; } // files with no/invalid baseScore: legacy category bases still apply
  let have = null, done = 0, todo = 0, skipped = 0;
  const merging = mode !== 'replace' && obj.entries && typeof obj.entries === 'object';
  if (merging) { have = new Set((await A.list('entries')).map(d => d.id)); const ids = Object.keys(obj.entries); todo = ids.filter(id => !have.has(id)).length; skipped = ids.length - todo; } // dev-only, once per import
  try {
  for (const c of COLS.filter(k => obj[k] && typeof obj[k] === 'object')) {
    if (mode === 'replace') for (const d of await A.list(c)) await A.remove(c, d.id);
    for (const [id, d] of Object.entries(obj[c])) {
      if (c === 'entries' && merging) { if (have.has(id)) continue; await A.set(c, id, d, { raw: true }); have.add(id); done++; continue; } // never overwrite an existing entry
      await A.set(c, id, d, { raw: true });
    }
  }
  } catch (e) { if (merging) throw new Error(`Đã nhập ${done}/${todo}, hãy chạy lại nhập (Gộp) để hoàn tất`); throw e; }
  if (obj.attendance && typeof obj.attendance === 'object') { // rules need by==uid & at==server time -> rewrite those two; marks/byName/date kept. Merge never overwrites an existing day.
    const haveA = new Set(mode === 'replace' ? [] : (await A.list('attendance')).map(d => d.id));
    if (mode === 'replace') for (const d of await A.list('attendance')) await A.remove('attendance', d.id);
    for (const [id, d] of Object.entries(obj.attendance)) {
      if (haveA.has(id) || !/^\d{4}-\d{2}-\d{2}(-c)?$/.test(id) || !d || typeof d.marks !== 'object') continue;
      await A.patch('attendance', id, { date: id.slice(0, 10), ...(id.length > 10 && { ses: 'c' }), by: getSession().uid, byName: String(d.byName || '').slice(0, 80), marks: d.marks }, { ts: ['at'] });
    }
  }
  if (obj.config) await A.set('config', 'main', { ...obj.config, ...((obj.config.titles || obj.titles) && { titles: obj.config.titles || obj.titles }) }, { merge: mode !== 'replace' });
  const cfg = await A.get('config', 'main');
  if (cfg?.currentCycleId && !(await A.get('cycles', cfg.currentCycleId)))
    await A.set('cycles', cfg.currentCycleId, { n: parseInt(cfg.currentCycleId.slice(1)) || 1, start: Date.now(), end: null, closed: false, summary: [] });
  return { added: done, skipped, merging };
}
export const signOut = async () => { await A.signOut(); setSession(null); };
