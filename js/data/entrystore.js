// Entry writes (add/edit/void/approve/purge): one entry = one outbox batch via weekstore.track. Re-exported by store.js (the facade views import).
import { getSession, can, role } from '../session.js';
import { track, invalidateWeek } from './weekstore.js';
import { weekStart, weekKey } from '../weeks.js';
const inv = at => invalidateWeek(weekKey(weekStart(at)));
let A;
export const bind = a => { A = a; };
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALPHA[b % ALPHA.length]).join('');
const need = (ok, msg = 'Bạn không có quyền làm việc này') => { if (!ok) throw new Error(msg); };
export const newEntryId = () => 'e_' + Date.now().toString(36) + rand(4);
const BACK = 199 * 864e5;
async function build(e) {
  const s = getSession();
  need(can('record', { groupId: e.groupId }));
  const at = e.at == null ? null : +e.at;
  if (at != null) { need(can('backdate')); need(at < Date.now() && at > Date.now() - BACK, 'Ngày không hợp lệ (tối đa 199 ngày trước)'); }
  const [rule, cfg] = await Promise.all([A.get('rules', e.ruleId), A.get('config', 'main')]);
  need(rule && rule.active !== false, 'Nội dung không tồn tại');
  if (e.studentId && role() === 'recorder') {
    const st = await A.get('students', e.studentId);
    need(st && st.groupId === s.groupId);
  }
  const studentId = rule.scope === 'group' ? null : e.studentId || null;
  need(rule.scope !== 'student' || studentId, 'Cần chọn học sinh');
  const qty = rule.perUnit ? Math.min(99, Math.max(1, e.qty | 0)) : 1, points = rule.points * qty;
  const doc = {
    cycleId: cfg?.currentCycleId ?? null, groupId: e.groupId, studentId, ruleId: e.ruleId,
    ruleName: rule.name, cat: rule.cat, unit: rule.points, qty, points, note: String(e.note || '').trim().slice(0, 500),
    by: s.uid, byName: s.role === 'dev' ? 'Quản trị' : s.name || '', byRole: s.role, byGroup: s.groupId ?? null, at: at ?? Date.now(),
    status: role() === 'recorder' && points > 0 ? 'pending' : 'ok', voidReason: '', voidBy: '',
  };
  if (e.replaces) doc.replaces = String(e.replaces);
  return { id: e.id || newEntryId(), doc, at };
}
// e.at (ms) = admin back-dated entry (rules: addedAt = server time). Normal entries use server time.
export async function addEntry(e) {
  const { id, doc, at } = await build(e);
  const entry = { id, ...doc }, it = await track(entry, [{ col: 'entries', id, data: doc, ...(at != null && { at }) }]);
  if (at != null) inv(at);
  return { ...entry, _out: it.state };
}
// Several students, same rule/qty/note/date: ONE batch (one outbox item), each entry built + validated like addEntry.
export async function addEntries(list) {
  if (list.length < 2) return [await addEntry(list[0])];
  const bs = await Promise.all(list.map(build)), es = bs.map(({ id, doc }) => ({ id, ...doc }));
  const it = await track(es, bs.map(({ id, doc, at }) => ({ col: 'entries', id, data: doc, ...(at != null && { at }) })));
  if (bs[0].at != null) inv(bs[0].at);
  return es.map(e => ({ ...e, _out: it.state }));
}
// Sửa = ONE batch: new entry (replaces: oldId) + void the old one. Never mutates entry fields in place.
export async function editEntry(oldId, e) {
  need(can('backdate'));
  const old = await A.get('entries', oldId);
  need(old && old.status !== 'void', 'Dòng này đã được thu hồi');
  const { id, doc, at } = await build({ ...e, at: e.at ?? old.at, replaces: oldId });
  const entry = { id, ...doc }, it = await track(entry, [{ col: 'entries', id, data: doc, ...(at != null && { at }) },
    { col: 'entries', id: oldId, data: { status: 'void', voidReason: 'Sửa lại', voidBy: getSession().uid }, merge: true }]);
  inv(old.at); inv(at);
  return { ...entry, _out: it.state };
}
export async function ruleUsable(id) { const r = await A.get('rules', id); return !!r && r.active !== false; }
// Xoá hẳn: only voided entries (rules enforce it too). Returns the number deleted.
export async function purgeEntries(list) {
  need(list.length && list.every(e => can('purge', { entry: e })));
  for (const e of list) await A.remove('entries', e.id);
  [...new Set(list.map(e => weekKey(weekStart(e.at))))].forEach(invalidateWeek);
  return list.length;
}
export async function voidEntry(id, reason) {
  const entry = await A.get('entries', id);
  need(entry && can('void', { entry }));
  need(reason && reason.trim(), 'Cần nhập lý do');
  reason = reason.trim().slice(0, 500);
  await A.set('entries', id, { status: 'void', voidReason: reason, voidBy: getSession().uid }, { merge: true });
  inv(entry.at);
}
export async function approveEntry(id) {
  const entry = await A.get('entries', id);
  need(entry && entry.status === 'pending' && can('approve', { entry }));
  await A.set('entries', id, { status: 'ok' }, { merge: true });
  inv(entry.at);
}
