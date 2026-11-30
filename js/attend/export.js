// Điểm danh · "Xuất Excel": học sinh × ngày học (P/K/T, blank = có mặt) + totals. Pure rows + button.
import { h } from '../ui/dom.js';
import { download } from '../ui/form.js';
import { toast } from '../ui/toast.js';
import { toCsv } from '../csv.js';
import { classDays, shortDay, STATUSES } from './logic.js';
import { sesOf, SES_LABEL } from './ses.js';
// One column per class day × buổi offered (`list`: ['s','c'] or ['s'] = old layout, no buổi in the header).
export function attendRows(roster, groups, docs, a, b, list = ['s', 'c']) {
  const cols = classDays(a, b).flatMap(d => list.map(k => [d, k])), by = new Map(docs.map(d => [d.date + '|' + sesOf(d), d.marks || {}])), gn = new Map(groups.map(g => [g.id, g.name]));
  const head = ['Học sinh', 'Tổ', ...cols.map(([d, k]) => shortDay(d) + (list.length > 1 ? ' · ' + SES_LABEL[k] : '')), 'Có phép (buổi)', 'Không phép (buổi)', 'Trễ (buổi)'];
  return [head, ...roster.map(s => {
    const c = { P: 0, K: 0, T: 0 };
    const cells = cols.map(([d, ses]) => { const key = d + '|' + ses; if (!by.has(key)) return ''; const m = by.get(key)[s.id], k = m && STATUSES.includes(m.s) ? m.s : ''; if (k) c[k]++; return k; });
    return [s.name, gn.get(s.groupId) || '', ...cells, c.P, c.K, c.T];
  })];
}
export const attendExportBtn = (name, getRows) => h('button', { class: 'btn btn-ghost pressable', type: 'button', onclick: () => { download(name, toCsv(getRows()), 'text/csv;charset=utf-8'); toast('Đã tải file Excel (CSV)'); } }, 'Xuất Excel');
