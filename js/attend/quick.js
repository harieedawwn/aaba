// Điểm danh quick sheet: 4 status buttons (tap = choose, tap again or `Lưu` = save), reason chips + Ghi chú, switch "Ghi nhận vào tuần", month line.
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { groupTag } from '../ui/components.js';
import * as store from '../data/store.js';
import { LABEL, REASONS, NOTE_MAX, monthOf, stats, countLine, today } from './logic.js';
import { sesOf } from './ses.js';
import { ICON } from './grid.js';
import { switchState } from './points.js';
import { switchRow } from './sesui.js';

// openQuick({student, group, mark, date, ses, doc, rules, canBack, onPick(mark|null, {deduct})})
export function openQuick({ student, group, mark, date, ses = 's', doc, rules = {}, canBack = false, onPick }) {
  const cur = mark?.s || null;
  let sh, sel = cur, touched = false;
  const sw = switchRow({ label: 'Ghi nhận vào tuần' });
  const note = h('input', { class: 'input', type: 'text', maxlength: String(NOTE_MAX), placeholder: 'Ghi chú', 'aria-label': 'Ghi chú', value: mark?.n || '', enterkeyhint: 'done',
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }, oninput: () => chipSync() });
  const chips = [];
  const chipSync = () => chips.forEach(([r, b]) => b.setAttribute('aria-pressed', String(note.value.trim() === r)));
  const detail = h('div', { class: 'stack' }), saveBtn = h('button', { class: 'btn btn-accent pressable att-save', type: 'button', onclick: () => save() }, 'Lưu');
  const save = () => {
    if (!sel) return done(null);
    const n = note.value.trim();
    done(n ? { s: sel, n } : { s: sel });
  };
  const done = m => { sh.close(); onPick(m, { deduct: sw.on }); };
  const btns = new Map();
  const choose = s => {
    if (!s) return done(null);                                  // Có mặt: one tap
    if (s === sel && (touched || s === cur)) return save();     // second tap on the chosen status = fast save
    sel = s; touched = true; paint();
  };
  const btn = (s, label, ic, tone) => { const b = h('button', { class: `att-q pressable ${tone}`, type: 'button', 'aria-pressed': String(cur === s), onclick: () => choose(s) }, icon(ic, 22), h('span', null, label)); btns.set(s, b); return b; };
  function paint() {
    for (const [s, b] of btns) if (s) b.setAttribute('aria-pressed', String(sel === s));
    chips.length = 0;
    const rs = sel && h('div', { class: 'fchips wrap' }, REASONS[sel].map(r => { const b = h('button', { class: 'fchip pressable', type: 'button', 'aria-pressed': 'false',
      onclick: () => { note.value = note.value.trim() === r ? '' : r; chipSync(); } }, r); chips.push([r, b]); return b; }));
    if (sel && sel !== cur) sw.set(switchState(rules[sel], date, today(), canBack));
    put(detail, sel ? [rs, h('div', { class: 'att-note' }, note),
      sel !== cur ? sw.el : (mark?.e ? h('p', { class: 'muted att-sw-t' }, 'Giữ nguyên điểm đã ghi vào tuần.') : null), saveBtn] : h('p', { class: 'muted' }, 'Chọn trạng thái để thêm lý do.'));
    chipSync();
  }
  const month = h('p', { class: 'muted att-month' }, '…');
  const mo = monthOf(date);
  store.attendRange(mo.a, mo.b).then(docs => {
    const all = docs.filter(d => !(d.date === date && sesOf(d) === ses)).concat(doc ? [{ ...doc, date, ses }] : []);
    put(month, `Tháng ${mo.m}: ${countLine(stats(all, [student]).perStudent.get(student.id))}`);
  }).catch(() => month.remove());
  const grid = h('div', { class: 'att-qgrid' }, btn(null, 'Có mặt', 'check', 'q-ok'), btn('P', LABEL.P, ICON.P, 'q-p'), btn('K', LABEL.K, ICON.K, 'q-k'), btn('T', LABEL.T, ICON.T, 'q-t'));
  btns.get(null).setAttribute('aria-pressed', 'false');
  sh = openSheet({ title: student.name, content: h('div', { class: 'stack att-quick' }, group && h('div', null, groupTag(group)), grid, detail, month) });
  paint();
  return sh;
}
