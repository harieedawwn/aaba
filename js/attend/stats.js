// Điểm danh · tab Thống kê: range chips, days marked / class days, totals, per-tổ cards, per-student table (K desc), detail sheet.
import { h, put } from '../ui/dom.js';
import * as store from '../data/store.js';
import { openSheet } from '../ui/sheet.js';
import { groupTag, emptyState, skeletonCards } from '../ui/components.js';
import { errMsg } from '../ui/act.js';
import { ranges, classDays, stats, statRows, shortDay, LABEL, SHORT, STATUSES, today } from './logic.js';
import { markBadge } from './grid.js';
import { attendRows, attendExportBtn } from './export.js';
import { sesList, SES_LABEL, SES_LOW } from './ses.js';

const TONE = { P: 'p', K: 'k', T: 't' };
const counts = c => h('span', { class: 'att-cnt' }, STATUSES.map(k => h('span', { class: `att-n is-${TONE[k]}${c[k] ? '' : ' zero'}`, title: LABEL[k] }, c[k])));

const pills = (c, L = SHORT) => STATUSES.map(k => h('span', { class: `att-pillc is-${TONE[k]}${c[k] ? '' : ' zero'}` }, `${L[k]} ${c[k]}`));

export function detailSheet(student, group, row, title) {
  return openSheet({ title: student.name, content: h('div', { class: 'stack' }, group && h('div', null, groupTag(group)),
    h('p', { class: 'muted' }, `${title}: ${STATUSES.map(k => `${SHORT[k].toLowerCase()} ${row[k]}`).join(' · ')} (tính theo buổi)`),
    row.list.length ? h('ul', { class: 'att-list' }, [...row.list].reverse().map(x => h('li', null, h('b', null, `${shortDay(x.date)} · ${SES_LABEL[x.ses || 's']}`), markBadge(x), x.n && h('span', { class: 'muted' }, x.n))))
      : h('p', { class: 'muted' }, 'Không vắng, không trễ ngày nào.')) });
}

// statsView(ctx) -> {el, setData(), destroy()}
export function statsView(ctx) {
  let key = 'month', sesKey = 'all', all = false, docs = null, err = null, tok = 0;
  const chips = h('div', { class: 'fchips wrap' }), sesChips = h('div', { class: 'fchips wrap att-sesf', role: 'group', 'aria-label': 'Buổi' }), body = h('div', { class: 'stack' }, skeletonCards(2));
  const el = h('div', { class: 'stack att-stats' }, chips, sesChips, body);
  async function load(fresh) {
    const r = ranges()[key], t = ++tok;
    docs = null; err = null; paint();
    try { const d = await store.attendRange(r.a, r.b, { fresh }); if (t === tok) docs = d; } catch (e) { if (t === tok) err = e; }
    if (t === tok) paint();
  }
  function paint() {
    const R = ranges();
    put(chips, Object.entries(R).map(([k, r]) => h('button', { class: 'fchip pressable', type: 'button', 'aria-pressed': String(k === key), onclick: () => { key = k; all = false; load(false); } }, r.label)));
    const sl = sesList(ctx.S.config);
    if (!sl.includes(sesKey)) sesKey = 'all';
    sesChips.hidden = sl.length < 2;
    put(sesChips, [['all', 'Cả ngày'], ...sl.map(k => [k, SES_LABEL[k]])].map(([k, l]) => h('button', { class: `fchip pressable${k === 'all' ? '' : ' ses-' + k}`, type: 'button', 'aria-pressed': String(k === sesKey), onclick: () => { sesKey = k; all = false; paint(); } }, l)));
    if (err) return put(body, emptyState({ icon: 'x', title: 'Không tải được', text: errMsg(err) }));
    if (!docs) return put(body, skeletonCards(2));
    const r = R[key], roster = ctx.S.roster, gm = new Map(ctx.S.groups.map(g => [g.id, g]));
    const days = classDays(r.a, r.b > today() ? today() : r.b), st = stats(docs.filter(d => d.date >= r.a && d.date <= r.b), roster, sesKey), rows = statRows(roster, st);
    const row = x => h('button', { class: 'att-row pressable', type: 'button', onclick: () => detailSheet(x.student, gm.get(x.student.groupId), x, r.label) },
      h('span', { class: 'att-row-name' }, h('span', null, x.student.name), groupTag(gm.get(x.student.groupId))), counts(x));
    const groups = [...ctx.S.groups].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    put(body,
      h('section', { class: 'card att-top' },
        h('div', { class: 'att-big' }, h('b', null, `${st.days.filter(d => days.includes(d)).length}/${days.length}`), ' ngày đã điểm danh'),
        h('p', { class: 'muted' }, `${r.label}${sesKey === 'all' ? '' : ' · buổi ' + SES_LOW[sesKey]} · ${shortDay(r.a)} → ${shortDay(r.b)} · đếm theo buổi vắng`),
        h('div', { class: 'att-tot' }, pills(st.totals, LABEL))),
      h('div', { class: 'att-gcards' }, groups.map(g => h('div', { class: 'card att-gcard' }, groupTag(g), h('div', { class: 'att-tot' }, pills(st.perGroup.get(g.id) || { P: 0, K: 0, T: 0 }))))),
      h('section', { class: 'card att-table' },
        h('div', { class: 'att-row att-row-h', 'aria-hidden': 'true' }, h('span', null, 'Học sinh'), h('span', { class: 'att-cnt' }, STATUSES.map(k => h('span', { class: 'att-n' }, h('small', null, SHORT[k]))))),
        rows.shown.length ? rows.shown.map(row) : h('p', { class: 'muted att-none' }, 'Chưa ai vắng hay đi trễ trong khoảng này.'),
        rows.shown.length + rows.zero.length ? attendExportBtn(`aaba-diem-danh-${r.a}_${r.b}.csv`, () => attendRows(roster, ctx.S.groups, docs.filter(d => d.date >= r.a && d.date <= r.b), r.a, r.b > today() ? today() : r.b, sl)) : null,
        rows.zero.length ? (all ? rows.zero.map(row) : h('button', { class: 'btn btn-ghost pressable att-all', type: 'button', onclick: () => { all = true; paint(); } }, `Hiện tất cả (${rows.zero.length})`)) : null));
  }
  load(true);
  return { el, setData: () => docs && paint(), destroy: () => { tok++; } };
}
