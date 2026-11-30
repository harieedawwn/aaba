// Điểm danh data (collection `attendance`, one doc per VN day). Re-exported by store.js. Spec: docs/spec/attendance.md.
// attendWatch(date, ses, cb, {onDenied}) live ONE doc (ses 's'|'c') · attendRange(a, b) one-time, cached per range, both buổi (split by doc.ses)
// attendSet(date, ses, sid, mark|null) · attendDone(date, ses). Sáng = id date (no `ses` field, as before 0.7); chiều = id date-c + ses:'c'.
import { getSession, can, role, ROLE_LABEL } from '../session.js';
import { editable, today, validIso, NOTE_MAX, STATUSES } from '../attend/logic.js';
import { docId } from '../attend/ses.js';
let A;
export const bind = a => { A = a; };
const need = (ok, msg = 'Bạn không có quyền làm việc này') => { if (!ok) throw new Error(msg); };
const cache = new Map(); // 'a|b' -> Promise<docs>
const drop = date => { for (const k of [...cache.keys()]) { const [a, b] = k.split('|'); if (date >= a && date <= b) cache.delete(k); } };

export function attendWatch(date, ses, cb, opts = {}) { return A.watchDoc('attendance', docId(date, ses), cb, opts); }
export function attendRange(a, b, { fresh = false } = {}) {
  const k = a + '|' + b;
  if (fresh || !cache.has(k)) cache.set(k, A.attendBetween(a, b).catch(e => { cache.delete(k); throw e; }));
  return cache.get(k);
}
const byName = () => { const s = getSession(); return String(s?.name || ROLE_LABEL[s?.role] || '').slice(0, 80); };
function guard(date, ses) {
  need(can('attend'));
  need(ses === 's' || ses === 'c', 'Buổi không hợp lệ');
  need(validIso(date), 'Ngày không hợp lệ');
  need(editable(date, today(), role() === 'dev'), 'Ngày này không sửa được nữa');
}
// Per-student, merge-safe: only marks.<sid> (+ date/by/byName/at) is written. mark = {s, n?, e?} | null (= có mặt).
export async function attendSet(date, ses, sid, mark) {
  guard(date, ses);
  need(typeof sid === 'string' && sid && !sid.includes('.'), 'Học sinh không hợp lệ');
  const base = { date, ...(ses === 'c' && { ses: 'c' }), by: getSession().uid, byName: byName() }, id = docId(date, ses);
  let r;
  if (mark) {
    need(STATUSES.includes(mark.s), 'Trạng thái không hợp lệ');
    const m = { s: mark.s, b: base.byName };
    const n = String(mark.n || '').trim().slice(0, NOTE_MAX); if (n) m.n = n;
    if (mark.e) m.e = String(mark.e);
    r = await A.patch('attendance', id, { ...base, ['marks.' + sid]: m }, { ts: ['at'] });
  } else r = await A.patch('attendance', id, base, { del: ['marks.' + sid], ts: ['at'] });
  drop(date);
  return r;
}
// "Lớp đủ": creates the day's doc with no marks. Only offered while the day has no doc (a marker racing it in the same second
// could lose that one mark: the empty map replaces `marks`; the UI hides the button as soon as any doc exists).
export async function attendDone(date, ses) {
  guard(date, ses);
  const r = await A.patch('attendance', docId(date, ses), { date, ...(ses === 'c' && { ses: 'c' }), by: getSession().uid, byName: byName(), marks: {} }, { ts: ['at'] });
  drop(date);
  return r;
}
