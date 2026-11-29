// Điểm danh quick sheet: 4 big status buttons (one tap saves + closes), reason chips + Ghi chú for the current status, month line.
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { groupTag } from '../ui/components.js';
import * as store from '../data/store.js';
import { LABEL, REASONS, NOTE_MAX, monthOf, stats, countLine } from './logic.js';
import { ICON } from './grid.js';

// openQuick({student, group, mark, date, doc, onPick(mark|null)})
export function openQuick({ student, group, mark, date, doc, onPick }) {
  const cur = mark?.s || null;
  let sh;
  const pick = m => { sh.close(); onPick(m); };
  const btn = (s, label, ic, tone) => h('button', { class: `att-q pressable ${tone}`, type: 'button', 'aria-pressed': String(cur === s),
    onclick: () => (s === cur ? sh.close() : pick(s ? { s } : null)) }, icon(ic, 22), h('span', null, label));
  const note = h('input', { class: 'input', type: 'text', maxlength: String(NOTE_MAX), placeholder: 'Ghi chú', 'aria-label': 'Ghi chú', value: mark?.n || '', enterkeyhint: 'done',
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); saveNote(); } } });
  const saveNote = () => { const n = note.value.trim(); if (n !== (mark?.n || '')) pick({ ...mark, n }); else sh.close(); };
  const reasons = cur && h('div', { class: 'att-reasons' },
    h('div', { class: 'fchips wrap' }, REASONS[cur].map(r => h('button', { class: 'fchip pressable', type: 'button', 'aria-pressed': String(mark?.n === r),
      onclick: () => pick({ ...mark, n: mark?.n === r ? '' : r }) }, r))),
    h('div', { class: 'att-note' }, note, h('button', { class: 'btn btn-ghost pressable', type: 'button', onclick: saveNote }, 'Lưu')));
  const month = h('p', { class: 'muted att-month' }, '…');
  const mo = monthOf(date);
  store.attendRange(mo.a, mo.b).then(docs => {
    const all = docs.filter(d => d.date !== date).concat(doc ? [{ ...doc, date }] : []);
    put(month, `Tháng ${mo.m}: ${countLine(stats(all, [student]).perStudent.get(student.id))}`);
  }).catch(() => month.remove());
  sh = openSheet({ title: student.name, content: h('div', { class: 'stack att-quick' },
    group && h('div', null, groupTag(group)),
    h('div', { class: 'att-qgrid' }, btn(null, 'Có mặt', 'check', 'q-ok'), btn('P', LABEL.P, ICON.P, 'q-p'), btn('K', LABEL.K, ICON.K, 'q-k'), btn('T', LABEL.T, ICON.T, 'q-t')),
    reasons || h('p', { class: 'muted' }, 'Chọn trạng thái để thêm lý do.'),
    month) });
  return sh;
}
