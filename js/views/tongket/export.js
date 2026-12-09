// "Xuất Excel" for Tổng kết tháng / 3 tháng: rows = tổ (by rank), columns = weeks + Tổng. Weeks not loaded / future -> empty.
import { h } from '../../ui/dom.js';
import { download } from '../../ui/form.js';
import { toast } from '../../ui/toast.js';
import { toCsv } from '../../csv.js';
export function tuanRows(rows, weeks, label, cellOf) {
  return [['Hạng', 'Tổ', ...weeks.map(label), 'Tổng'], ...rows.map(r => [r.rank, r.g.name, ...weeks.map(w => cellOf(r.g, w)), r.t])];
}
export const exportBtn = (name, getRows, label = 'Xuất Excel') => h('button', { class: 'btn btn-ghost pressable', type: 'button', onclick: () => { download(name, toCsv(getRows()), 'text/csv;charset=utf-8'); toast('Đã tải file Excel (CSV)'); } }, label);
