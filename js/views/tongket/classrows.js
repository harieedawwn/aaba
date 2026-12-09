// Tổng kết · Bảng cả lớp: pure row building + week CSV rows. No DOM.
import { groupScore } from '../../scoring.js';
export const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().trim();
const byAt = (a, b) => a.at - b.at;
const net = es => es.reduce((t, e) => t + (e.status === 'ok' ? e.points : 0), 0);

// -> [{group, gEntries, rows:[{student, name, lines, net, clean}], net}] . Void entries never shown; pending shown but not in net.
// f = {only:bool (Chỉ có điểm), g:groupId|'' , q:text}
export function classRows({ groups, students, entries, f = {} }) {
  const live = entries.filter(e => e.status !== 'void'), q = fold(f.q);
  return groups.filter(g => !f.g || g.id === f.g).map(g => {
    const mine = live.filter(e => e.groupId === g.id).sort(byAt);
    const gEntries = mine.filter(e => !e.studentId);
    const ids = new Set(students.filter(s => s.groupId === g.id).map(s => s.id));
    const stu = students.filter(s => s.groupId === g.id).map(s => ({ id: s.id, name: s.name, s }));
    for (const e of mine) if (e.studentId && !ids.has(e.studentId)) { ids.add(e.studentId); stu.push({ id: e.studentId, name: 'Học sinh đã xoá', s: null }); }
    stu.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    let rows = stu.map(x => { const lines = mine.filter(e => e.studentId === x.id); return { student: x.s, id: x.id, name: x.name, lines, net: net(lines), clean: !lines.length }; });
    if (f.only) rows = rows.filter(r => !r.clean);
    if (q) rows = rows.filter(r => fold(r.name).includes(q));
    return { group: g, gEntries, rows, net: net(mine) };
  }).filter(b => !(f.only || q) || b.rows.length || (!q && b.gEntries.length));
}

const ISO = t => new Date(+t + 7 * 36e5).toISOString().slice(0, 10).split('-').reverse().join('/');
const content = e => e.ruleName + (e.qty > 1 ? ` ×${e.qty}` : '') + (e.status === 'pending' ? ' (chờ xác nhận)' : '');
// Rows for "Xuất Excel tuần": one per entry, one 'Không' per clean student, then tổ totals (totals = ranking).
export function weekCsv({ groups, students, entries, config }) {
  const out = [['Tổ', 'Học sinh', 'Nội dung', 'Lí do', 'Điểm', 'Ngày', 'Người ghi']];
  for (const b of classRows({ groups, students, entries })) {
    for (const e of b.gEntries) out.push([b.group.name, 'Cả tổ', content(e), e.note || '', e.points, ISO(e.at), e.byName || '']);
    for (const r of b.rows) {
      if (r.clean) out.push([b.group.name, r.name, 'Không', '', 0, '', '']);
      for (const e of r.lines) out.push([b.group.name, r.name, content(e), e.note || '', e.points, ISO(e.at), e.byName || '']);
    }
  }
  out.push([]);
  for (const g of groups) {
    const s = groupScore(g.id, entries, config);
    out.push([g.name, 'TỔNG TỔ', 'Cộng/trừ trong tuần', '', s.plus + s.minus]);
    out.push([g.name, 'ĐIỂM TỔ', `Điểm gốc ${s.total - s.plus - s.minus} + cộng/trừ`, '', s.total]);
  }
  return out;
}
