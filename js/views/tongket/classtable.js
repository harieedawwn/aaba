// Tổng kết · Tuần: "Bảng cả lớp" (every student by tổ: Tên · Nội dung · Lí do · Điểm). Returns {el, jump(groupId)}.
import { h, put } from '../../ui/dom.js';
import { fmtPts, fmtNum } from '../../format.js';
import { entrySheet } from '../../ui/components.js';
import { classRows, weekCsv } from './classrows.js';
import { exportBtn } from './export.js';

const sign = n => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const pts = n => h('span', { class: 'amt ' + sign(n) }, fmtPts(n));

export function classBlock({ entries, M, ctx, weekKey }) {
  const f = { only: false, g: '', q: '' };
  const bar = h('div', { class: 'cl-bar' }), list = h('div', { class: 'cl-list' });
  const el = h('section', { class: 'cl', id: 'bang-ca-lop', 'aria-label': 'Bảng cả lớp' }, h('h2', { class: 'cl-h' }, 'Bảng cả lớp'), bar, list,
    exportBtn(`aaba-tuan-${weekKey}.csv`, () => weekCsv({ groups: M.groups, students: M.students, entries, config: M.config }), 'Xuất Excel tuần'));
  const line = (e, g, s) => {
    const open = () => entrySheet(e, { group: g, student: s, readOnly: ctx.readOnly });
    return h('div', { class: 'cl-l pressable' + (e.status === 'pending' ? ' is-pend' : ''), role: 'button', tabindex: '0', onclick: open, onkeydown: ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } } },
      h('span', { class: 'cl-c' }, e.ruleName, e.qty > 1 && ` ×${e.qty}`, e.status === 'pending' && h('span', { class: 'muted' }, ' · chờ xác nhận')),
      h('span', { class: 'cl-r muted' }, e.note || ''), pts(e.points));
  };
  function paint() {
    const blocks = classRows({ groups: M.groups, students: M.students, entries, f });
    put(bar,
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Lọc bảng' }, [[false, 'Cả lớp'], [true, 'Chỉ có điểm']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(f.only === v), onclick: () => { f.only = v; paint(); } }, l))),
      h('input', { class: 'input cl-q', type: 'search', placeholder: 'Tìm tên…', 'aria-label': 'Tìm tên học sinh', value: f.q, autocomplete: 'off', oninput: ev => { f.q = ev.target.value; paintList(); } }),
      h('div', { class: 'fchips', role: 'group', 'aria-label': 'Lọc theo tổ' }, [['', 'Mọi tổ'], ...M.groups.map(g => [g.id, g.name, g.color])].map(([v, l, c]) =>
        h('button', { type: 'button', class: 'fchip pressable' + (c ? ` gchip g-${c}` : ''), 'aria-pressed': String(f.g === v), onclick: () => { f.g = v; paint(); } }, l))));
    paintList(blocks);
  }
  function paintList(blocks = classRows({ groups: M.groups, students: M.students, entries, f })) {
    if (!blocks.some(b => b.rows.length || b.gEntries.length)) { put(list, h('p', { class: 'muted cl-none' }, f.q ? 'Không có bạn nào tên như vậy.' : 'Chưa có học sinh nào.')); return; }
    put(list, ...blocks.map(b => h('div', { class: `cl-g g-${b.group.color}` },
      h('div', { class: 'cl-gh' }, h('b', null, b.group.name), h('span', { class: 'muted' }, `${b.rows.length} bạn`), h('span', { class: 'cl-gn amt ' + sign(b.net) }, b.net ? fmtPts(b.net) : fmtNum(0))),
      h('div', { class: 'cl-cols', 'aria-hidden': 'true' }, h('span', null, 'Tên'), h('div', { class: 'cl-l' }, h('span', null, 'Nội dung'), h('span', null, 'Lí do'), h('span', { class: 'cl-ph' }, 'Điểm'))),
      b.gEntries.length > 0 && h('div', { class: 'cl-row cl-grp' }, h('a', { class: 'cl-n' }, 'Cả tổ'), h('div', { class: 'cl-ls' }, b.gEntries.map(e => line(e, b.group, null)))),
      b.rows.map(r => h('div', { class: 'cl-row' + (r.clean ? ' is-clean' : '') },
        r.student ? h('a', { class: 'cl-n', href: '#/tongket/tracuu/' + r.id }, r.name) : h('span', { class: 'cl-n' }, r.name),
        r.clean ? h('div', { class: 'cl-ls' }, h('div', { class: 'cl-l' }, h('span', { class: 'cl-c muted' }, 'Không'), h('span', { class: 'cl-r' }), h('span', { class: 'amt' }, '0')))
          : h('div', { class: 'cl-ls' }, r.lines.map(e => line(e, b.group, r.student)), r.lines.length > 1 && h('div', { class: 'cl-t' }, h('span', null, 'Tổng'), pts(r.net))))))));
  }
  paint();
  return { el, jump: gid => { f.g = gid; f.only = false; f.q = ''; paint(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
}
