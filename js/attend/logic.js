// Điểm danh: pure logic (no DOM). Dates are VN ISO days 'YYYY-MM-DD'. Spec: docs/spec/attendance.md.
// A student missing from doc.marks = có mặt. doc null = chưa điểm danh; doc with empty marks = lớp đủ.
import { noonOf, isoDate, dowOf, weekStart, DAY } from '../weeks.js';
import { sesOf, SES_LONG } from './ses.js';

export const STATUSES = ['P', 'K', 'T'];
export const LABEL = { P: 'Có phép', K: 'Không phép', T: 'Đi trễ' };
export const SHORT = { P: 'Có phép', K: 'Không phép', T: 'Trễ' };
export const LONG = { P: 'Vắng có phép', K: 'Vắng không phép', T: 'Đi trễ' };
export const REASONS = { P: ['Ốm', 'Việc gia đình', 'Đi thi/thi đấu'], K: [], T: ['5 phút', '15 phút', 'Cả tiết 1'] };
export const NOTE_MAX = 120, EDIT_DAYS = 199; // ~ a school year back, same window as back-dated points
const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const WDS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// ---- days ----
export const ms = iso => noonOf(iso);                               // noon VN of that day
export const today = (now = Date.now()) => isoDate(now);
export const addDays = (iso, n) => isoDate(ms(iso) + n * DAY);
export const dow = iso => dowOf(ms(iso));
export const isClassDay = iso => dow(iso) !== 0;                    // T2..T7 (Sunday off)
export const validIso = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && ms(s) != null && isoDate(ms(s)) === s;
// next/previous class day (skips Sundays)
export function stepDay(iso, dir) { let d = addDays(iso, dir); if (!isClassDay(d)) d = addDays(d, dir); return d; }
// latest class day ≤ iso (Sunday -> Saturday)
export const classDayOn = iso => (isClassDay(iso) ? iso : addDays(iso, -1));
export function classDays(a, b) { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) if (isClassDay(d)) out.push(d); return out; }
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
// Markers may edit today and the previous EDIT_DAYS days (dev: any past day); never future days.
export function editable(iso, now = today(), dev = false) { const back = daysBetween(iso, now); return back >= 0 && (dev || back <= EDIT_DAYS); }
const dmy = iso => { const [y, m, d] = iso.split('-').map(Number); return [d, m, y]; };
export const shortDay = iso => { const [d, m] = dmy(iso); return `${WDS[dow(iso)]} ${d}/${m}`; };
export const longDay = iso => { const [d, m, y] = dmy(iso); return `${WD[dow(iso)]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };
// Day pills: Mon of the previous school week .. Sat of the week holding iso (12 class days).
export function stripDays(iso) { const mon = addDays(iso, -((dow(iso) + 6) % 7)); return classDays(addDays(mon, -7), addDays(mon, 5)); }

// ---- ranges for Thống kê: [a, b] inclusive, b never after today ----
export function ranges(now = today()) {
  const cap = d => (d > now ? now : d);
  const [y, m] = now.split('-').map(Number), p2 = n => String(n).padStart(2, '0');
  const m1 = `${y}-${p2(m)}-01`, pm = m === 1 ? `${y - 1}-12-01` : `${y}-${p2(m - 1)}-01`;
  const ws = isoDate(weekStart(ms(now)));
  return {
    week: { label: 'Tuần này', a: ws, b: cap(addDays(ws, 6)) },
    month: { label: 'Tháng này', a: m1, b: now },
    prev: { label: 'Tháng trước', a: pm, b: addDays(m1, -1) },
    d30: { label: '30 ngày', a: addDays(now, -29), b: now },
  };
}
export const monthOf = iso => ({ a: iso.slice(0, 8) + '01', b: iso, m: +iso.slice(5, 7) });

// ---- search: diacritics-insensitive (đ -> d) ----
export const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().trim();
export const matches = (name, q) => !fold(q) || fold(name).includes(fold(q));

// ---- roster ----
const coll = new Intl.Collator('vi');
export function roster(groups, students) {
  const go = new Map(groups.map(g => [g.id, g.order ?? 99]));
  return students.filter(s => s.active !== false)
    .sort((a, b) => (go.get(a.groupId) ?? 99) - (go.get(b.groupId) ?? 99) || coll.compare(a.name || '', b.name || ''));
}
const markOf = (marks, id) => { const m = marks && marks[id]; return m && STATUSES.includes(m.s) ? m : null; };

// summary(students, doc) -> {total, present, P, K, T, done}. Có mặt = sĩ số − vắng − trễ (spec example: 1+1+1 of 40 -> 37/40).
export function summary(students, doc) {
  const out = { total: students.length, present: students.length, P: 0, K: 0, T: 0, done: !!doc };
  for (const s of students) { const m = markOf(doc?.marks, s.id); if (!m) continue; out[m.s]++; out.present--; }
  return out;
}
export function groupSummary(students, doc) {
  const by = new Map();
  for (const s of students) {
    const g = by.get(s.groupId) || { total: 0, present: 0 }; g.total++;
    const m = markOf(doc?.marks, s.id); if (!m) g.present++;
    by.set(s.groupId, g);
  }
  return by;
}
// visible tiles: status filter set (empty = all), onlyMarked, search text.
// `keep` = ids touched in this view: they stay visible while filtered so a mark can be changed back.
// A search looks through the whole class (so a marker can find and mark someone while 'Chỉ hiện vắng/trễ' is on).
export function filterStudents(students, doc, { status = [], onlyMarked = false, q = '', keep = null } = {}) {
  const qq = String(q || '').trim();
  return students.filter(s => {
    const m = markOf(doc?.marks, s.id);
    if (keep?.has(s.id)) return matches(s.name, q);
    if (qq) return matches(s.name, q);
    if (status.length && !(m && status.includes(m.s))) return false;
    if (onlyMarked && !m) return false;
    return matches(s.name, q);
  });
}
const why = n => (n ? ` (${n.charAt(0).toLowerCase()}${n.slice(1)})` : '');
export function classTitle(className) { const c = String(className || '').trim(); return c ? (/^lớp/i.test(c) ? c : `lớp ${c}`) : 'lớp'; }
// Report text (Sao chép báo cáo). students must already be roster-sorted (tổ, then name).
export function reportText({ className, date, ses = 's', students, doc }) {
  const head = `Điểm danh ${classTitle(className)} · ${SES_LONG[ses]} · ${longDay(date)}`;
  if (!doc) return `${head}\nChưa điểm danh`;
  const s = summary(students, doc), lines = [head, `Sĩ số ${s.total} · Có mặt ${s.present}`];
  for (const k of STATUSES) {
    const who = students.map(st => [st, markOf(doc.marks, st.id)]).filter(([, m]) => m && m.s === k);
    if (who.length) lines.push(`${LONG[k]} (${who.length}): ${who.map(([st, m]) => st.name + why(m.n)).join(', ')}`);
  }
  return lines.join('\n');
}
// Dot colour for a day pill: none (chưa) | full (đủ) | gap (có vắng/trễ)
export const dayState = (doc, ids) => (!doc ? 'none' : ids.some(id => markOf(doc.marks, id)) ? 'gap' : 'full');

// ---- stats over a range of docs ----
// -> {days: [marked iso], perStudent: Map(id -> {P,K,T,total, list:[{date,ses,s,n}]}), totals:{P,K,T}, perGroup: Map(gid -> {P,K,T})}
// Counts are per buổi (a student absent sáng + chiều = 2). ses: 'all' (default) | 's' | 'c'.
export function stats(docs, students, ses = 'all') {
  const ids = new Set(students.map(s => s.id)), gid = new Map(students.map(s => [s.id, s.groupId]));
  const perStudent = new Map(students.map(s => [s.id, { P: 0, K: 0, T: 0, total: 0, list: [] }]));
  const totals = { P: 0, K: 0, T: 0 }, perGroup = new Map();
  const sorted = docs.filter(d => ses === 'all' || sesOf(d) === ses).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : sesOf(a) === 'c' ? 1 : -1));
  for (const d of sorted) for (const [id, m] of Object.entries(d.marks || {})) {
    if (!ids.has(id) || !STATUSES.includes(m?.s)) continue;
    const p = perStudent.get(id); p[m.s]++; p.total++; p.list.push({ date: d.date, ses: sesOf(d), s: m.s, n: m.n || '' });
    totals[m.s]++;
    const g = perGroup.get(gid.get(id)) || { P: 0, K: 0, T: 0 }; g[m.s]++; perGroup.set(gid.get(id), g);
  }
  return { days: [...new Set(sorted.map(d => d.date))], perStudent, totals, perGroup };
}
// table rows: sorted by K desc, then total desc, then roster order; zero rows split off
export function statRows(students, st) {
  const idx = new Map(students.map((s, i) => [s.id, i]));
  const rows = students.map(s => ({ student: s, ...st.perStudent.get(s.id) }))
    .sort((a, b) => b.K - a.K || b.total - a.total || idx.get(a.student.id) - idx.get(b.student.id));
  return { shown: rows.filter(r => r.total), zero: rows.filter(r => !r.total) };
}
export const countLine = c => `có phép ${c.P} · không phép ${c.K} · trễ ${c.T}`;
