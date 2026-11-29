// Điểm danh data (collection `attendance`, one doc per VN day). Re-exported by store.js. Spec: docs/spec/attendance.md.
// attendWatch(date, cb, {onDenied}) live ONE doc · attendRange(a, b) one-time, cached per range · attendSet(date, sid, mark|null) · attendDone(date)
import { getSession, can, role, ROLE_LABEL } from '../session.js';
import { editable, today, validIso, NOTE_MAX, STATUSES } from '../attend/logic.js';
let A;
export const bind = a => { A = a; };
const need = (ok, msg = 'Bạn không có quyền làm việc này') => { if (!ok) throw new Error(msg); };
const cache = new Map(); // 'a|b' -> Promise<docs>
const drop = date => { for (const k of [...cache.keys()]) { const [a, b] = k.split('|'); if (date >= a && date <= b) cache.delete(k); } };

export function attendWatch(date, cb, opts = {}) { return A.watchDoc('attendance', date, cb, opts); }
export function attendRange(a, b, { fresh = false } = {}) {
  const k = a + '|' + b;
  if (fresh || !cache.has(k)) cache.set(k, A.attendBetween(a, b).catch(e => { cache.delete(k); throw e; }));
  return cache.get(k);
}
const byName = () => { const s = getSession(); return String(s?.name || ROLE_LABEL[s?.role] || '').slice(0, 80); };
function guard(date) {
  need(can('attend'));
  need(validIso(date), 'Ngày không hợp lệ');
  need(editable(date, today(), role() === 'dev'), 'Ngày này không sửa được nữa');
}
// Per-student, merge-safe: only marks.<sid> (+ date/by/byName/at) is written. mark = {s, n?, e?} | null (= có mặt).
export async function attendSet(date, sid, mark) {
  guard(date);
  need(typeof sid === 'string' && sid && !sid.includes('.'), 'Học sinh không hợp lệ');
  const base = { date, by: getSession().uid, byName: byName() };
  let r;
  if (mark) {
    need(STATUSES.includes(mark.s), 'Trạng thái không hợp lệ');
    const m = { s: mark.s, b: base.byName };
    const n = String(mark.n || '').trim().slice(0, NOTE_MAX); if (n) m.n = n;
    if (mark.e) m.e = String(mark.e);
    r = await A.patch('attendance', date, { ...base, ['marks.' + sid]: m }, { ts: ['at'] });
  } else r = await A.patch('attendance', date, base, { del: ['marks.' + sid], ts: ['at'] });
  drop(date);
  return r;
}
// "Lớp đủ": creates the day's doc with no marks. Only offered while the day has no doc (a marker racing it in the same second
// could lose that one mark: the empty map replaces `marks`; the UI hides the button as soon as any doc exists).
export async function attendDone(date) {
  guard(date);
  const r = await A.patch('attendance', date, { date, by: getSession().uid, byName: byName(), marks: {} }, { ts: ['at'] });
  drop(date);
  return r;
}
