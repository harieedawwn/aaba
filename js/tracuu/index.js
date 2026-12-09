// Tổng kết · Tra cứu (#/tongket/tracuu[/:studentId]): pick a student, see every entry from before until now.
import { h, put } from '../ui/dom.js';
import * as store from '../data/store.js';
import { navigate } from '../router.js';
import { pageHeader, emptyState, skeletonCards, groupTag } from '../ui/components.js';
import { fmtPts, fmtNum, fmtDate } from '../format.js';
import { WD_SHORT, dowOf } from '../weeks.js';
import { fold } from '../views/tongket/classrows.js';
import { entryLine } from '../views/tongket/parts.js';
import { tags } from '../views/tongket/tags.js';
import { exportBtn } from '../views/tongket/export.js';
import { RANGES, pick, summarize, byRule, order, studentCsv } from './logic.js';

const sign = n => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const cell = (l, v, cls = '') => h('div', { class: 'tr-c ' + cls }, h('div', { class: 'tr-cv' }, v), h('div', { class: 'tr-cl muted' }, l));
export function tabs() {
  const a = (href, l, on) => h('a', { class: 'seg-a', href, 'aria-pressed': String(!!on), ...(on ? { 'aria-current': 'page' } : {}) }, l);
  return h('div', { class: 'seg tr-tabs', role: 'group', 'aria-label': 'Kiểu tổng kết' }, a('#/tongket', 'Tuần'), a('#/tongket/thang/now', 'Tháng'), a('#/tongket/quy/now', '3 tháng'), a('#/tongket/tracuu', 'Tra cứu', true));
}

export default function tracuu({ params: [sid] }) {
  const M = {}, S = { q: '', g: '', range: 'all', dir: 'new' };
  let ents = null, denied = false, sub = null, gone = false;
  const body = h('div', { class: 'stack' }, ...skeletonCards(2));
  const el = h('div', { class: 'view narrow tk tr' }, pageHeader('Tổng kết'), tabs(), body);
  const ready = () => ['config', 'groups', 'students'].every(k => M[k] !== undefined);
  const st = () => M.students.find(s => s.id === sid);

  function picker() {
    const gm = new Map(M.groups.map(g => [g.id, g]));
    const lst = h('div', { class: 'tr-list card' }), draw = () => { const qq = fold(S.q); const ls = M.students.filter(s => (!S.g || s.groupId === S.g) && (!qq || fold(s.name).includes(qq))).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      put(lst, ...(ls.length ? ls.map(s => h('a', { class: 'tr-it pressable', href: '#/tongket/tracuu/' + s.id }, h('span', { class: 'tr-nm' }, s.name), groupTag(gm.get(s.groupId)))) : [h('p', { class: 'muted tr-none' }, 'Không tìm thấy bạn nào.')])); };
    const chips = () => h('div', { class: 'fchips', role: 'group', 'aria-label': 'Lọc theo tổ' }, [['', 'Mọi tổ'], ...M.groups.map(g => [g.id, g.name, g.color])].map(([v, l, c]) =>
      h('button', { type: 'button', class: 'fchip pressable' + (c ? ` gchip g-${c}` : ''), 'aria-pressed': String(S.g === v), onclick: () => { S.g = v; paint(); } }, l)));
    draw();
    put(body, h('input', { class: 'input', type: 'search', placeholder: 'Tìm tên học sinh…', 'aria-label': 'Tìm tên học sinh', value: S.q, autocomplete: 'off', oninput: ev => { S.q = ev.target.value; draw(); } }), chips(), lst);
  }
  function detail() {
    const s = st(), g = M.groups.find(x => x.id === s?.groupId);
    if (!s) return put(body, emptyState({ icon: 'user', title: 'Không tìm thấy học sinh', action: { label: 'Chọn bạn khác', href: '#/tongket/tracuu' } }));
    if (denied) return put(body, emptyState({ icon: 'shield', title: 'Không có quyền xem', text: 'Tài khoản của bạn chưa xem được lịch sử này.' }));
    if (!ents) return put(body, ...skeletonCards(2));
    const es = pick(ents, S.range), sum = summarize(es), rules = byRule(es), tl = order(es, S.dir);
    const ctx = { gm: new Map(M.groups.map(x => [x.id, x])), sm: new Map(M.students.map(x => [x.id, x])), readOnly: true, tags };
    const seg = (items, key, fn) => h('div', { class: 'seg', role: 'group' }, items.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(S[key] === v), onclick: () => { S[key] = v; fn(); } }, l)));
    put(body,
      h('a', { class: 'btn btn-ghost tr-back', href: '#/tongket/tracuu' }, '← Chọn bạn khác'),
      h('section', { class: 'card tr-who' }, h('h2', { class: 'tr-name' }, s.name), groupTag(g)),
      seg(RANGES, 'range', detail),
      h('section', { class: 'tr-sum', 'aria-label': 'Tóm tắt' }, cell('Số lần vi phạm', fmtNum(sum.times)), cell('Tổng trừ', fmtPts(sum.minus), 'neg'), cell('Tổng cộng', fmtPts(sum.plus), 'pos'), cell('Điểm ròng', fmtPts(sum.net), sign(sum.net))),
      h('section', { class: 'card' }, h('div', { class: 'tk-h' }, 'Theo nội dung'),
        rules.length ? rules.map(r => h('details', { class: 'tr-rule' }, h('summary', { class: 'tk-mem pressable' }, h('span', { class: 'tk-rn' }, r.name, h('span', { class: 'muted' }, ` · ${r.times} lần`)), h('b', { class: 'amt ' + sign(r.points) }, fmtPts(r.points))),
          h('div', { class: 'tr-dates muted' }, r.ats.map(t => `${WD_SHORT[dowOf(t)]} ${fmtDate(t)}`).join(' · '))))
          : h('p', { class: 'muted' }, 'Chưa có điểm nào trong khoảng này.')),
      h('section', { class: 'card' }, h('div', { class: 'tr-tlh' }, h('div', { class: 'tk-h' }, `Dòng thời gian (${tl.length})`), seg([['new', 'Mới → Cũ'], ['old', 'Cũ → Mới']], 'dir', detail)),
        tl.length ? tl.map(e => entryLine(e, ctx)) : h('p', { class: 'muted' }, 'Chưa có dòng nào.')),
      tl.length > 0 && exportBtn(`aaba-tra-cuu-${fold(s.name).replace(/\s+/g, '-')}.csv`, () => studentCsv(s.name, g?.name || '', es), 'Xuất Excel'));
  }
  function paint() { if (!ready()) return; sid ? detail() : picker(); }
  const subs = ['config', 'groups', 'students'].map(c => store.on(c, v => { M[c] = v; paint(); }));
  if (sid) sub = store.studentEntries(sid, es => { ents = es; denied = false; if (!gone) paint(); }, () => { denied = true; ents = ents || []; paint(); });
  return { el, destroy: () => { gone = true; sub?.(); subs.forEach(u => u()); } };
}
