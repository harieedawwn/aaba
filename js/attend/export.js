// Điểm danh · "Xuất Excel": học sinh × ngày học (P/K/T, blank = có mặt) + totals. Pure rows + button.
import { h } from '../ui/dom.js';
import { download } from '../ui/form.js';
import { toast } from '../ui/toast.js';
import { toCsv } from '../csv.js';
import { classDays, shortDay, STATUSES } from './logic.js';
export function attendRows(roster, groups, docs, a, b) {
  const days = classDays(a, b), by = new Map(docs.map(d => [d.date, d.marks || {}])), gn = new Map(groups.map(g => [g.id, g.name]));
  const head = ['Học sinh', 'Tổ', ...days.map(shortDay), 'Có phép', 'Không phép', 'Trễ'];
  return [head, ...roster.map(s => {
    const c = { P: 0, K: 0, T: 0 };
    const cells = days.map(d => { if (!by.has(d)) return ''; const m = by.get(d)[s.id], k = m && STATUSES.includes(m.s) ? m.s : ''; if (k) c[k]++; return k; });
    return [s.name, gn.get(s.groupId) || '', ...cells, c.P, c.K, c.T];
  })];
}
export const attendExportBtn = (name, getRows) => h('button', { class: 'btn btn-ghost pressable', type: 'button', onclick: () => { download(name, toCsv(getRows()), 'text/csv;charset=utf-8'); toast('Đã tải file Excel (CSV)'); } }, 'Xuất Excel');
