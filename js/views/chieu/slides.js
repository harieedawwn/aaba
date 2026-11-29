// Trình chiếu: title / tổ / Nổi bật slides (DOM). Student names are .ch-nm spans so H can mask them.
import { h } from '../../ui/dom.js';
import { fmtNum, fmtPts, MINUS } from '../../format.js';
import { icon } from '../../ui/icons.js';
import { shortRule } from './build.js';

export const tileTxt = n => ((n || '?').match(/\d+/) || [(n || '?')[0]])[0];
const words = t => t.split(' ').flatMap((w, i) => [i ? ' ' : '', h('span', { class: 'ch-w', 'aria-hidden': 'true' }, w)]);
// tappable tiles: detail payload kept off-DOM, read by index.js via tapOf()
const tapData = new WeakMap();
export const tapOf = el => tapData.get(el);
const tap = (cls, data, ...kids) => { const b = h('button', { class: `ch-tap ${cls}`, type: 'button', 'data-tap': '1', 'aria-haspopup': 'dialog' }, ...kids, h('span', { class: 'ch-chev', 'aria-hidden': 'true' }, icon('chevron', 16))); tapData.set(b, data); return b; };
export const nm = name => h('span', { class: 'ch-nm', 'data-n': name }, name);
export function maskNames(root, hide) { root.querySelectorAll('.ch-nm').forEach(e => { e.textContent = hide ? '·' : e.dataset.n; }); }
const names = list => [...list.slice(0, 4).flatMap((n, i) => [i ? ', ' : '', nm(n)]), list.length > 4 ? ` +${list.length - 4}` : ''];
export const plus = n => (n > 0 ? fmtPts(n) : '0'), minus = n => (n > 0 ? MINUS + fmtNum(n) : '0');

function titleSlide(s) {
  const c = s.className ? (/^lớp/i.test(s.className) ? s.className : `Lớp ${s.className}`) : '', who = [c, s.school].filter(Boolean).join(' · ');
  return h('section', { class: 'ch-s ch-title' }, s.isCurrent && h('span', { class: 'ch-tag' }, s.tag),
    h('h1', { class: 'ch-h1' }, s.title), h('div', { class: 'ch-rule' }), h('p', { class: 'ch-week' }, s.weekLabel),
    who && h('p', { class: 'ch-who' }, who), h('p', { class: 'ch-hint' }, 'Nhấn → để bắt đầu'));
}

// v4 tổ slide: colour band (tile, name, big week score, base → score) + stat pair + short rule rows + star/worst pair
function groupSlide(s) {
  const g = s.group, tot = s.total ?? 0, base = s.base ?? 0;
  const stat = (cls, label, v, f, n) => h('div', { class: `ch-stat ${cls}` }, h('span', { class: 'ch-stl' }, label),
    h('b', { class: 'ch-stv', 'data-v': v, 'data-f': f }, f === 'm' ? minus(v) : plus(v)), h('span', { class: 'ch-stc' }, `${n} lần`));
  const who = (cls, label, p, v, f) => p && h('div', { class: `ch-star ${cls}` }, h('span', { class: 'ch-sl' }, label),
    h('div', { class: 'ch-sr' }, h('b', { class: 'ch-sn' }, nm(p.name)), h('b', { class: `ch-amt ${f === 'm' ? 'n' : 'p'}`, 'data-v': v, 'data-f': f }, f === 'm' ? minus(v) : plus(v))));
  const pair = [who('ch-best', 'Bạn nổi bật của tổ', s.star, s.star?.net, 'p'), who('ch-worst', 'Bị trừ nhiều nhất', s.worst, s.worst?.minus, 'm')].filter(Boolean);
  const body = s.empty
    ? [h('p', { class: 'ch-empty' }, 'Tuần này tổ không có ghi nhận nào')]
    : [h('div', { class: 'ch-stats' }, stat('p', 'Cộng', s.plusSum, 'p', s.plusCount), stat('n', 'Trừ', s.minusSum, 'm', s.minusCount)),
      h('ul', { class: 'ch-lines' }, s.lines.map(l => h('li', null, tap('ch-ltap', { title: l.ruleName, sub: `${g.name} · ${l.count} lần · ${l.sign > 0 ? fmtPts(l.points) : MINUS + fmtNum(-l.points)}`, color: g.color, byStudent: true, items: [...l.items].sort((a, b) => b.at - a.at) },
        h('span', { class: 'ch-rn', title: l.ruleName }, l.short || l.ruleName), l.count > 1 ? h('span', { class: 'ch-x' }, `×${l.count}`) : h('span', { class: 'ch-x0' }),
        h('b', { class: 'ch-amt ' + (l.sign > 0 ? 'p' : 'n') }, l.sign > 0 ? plus(l.points) : minus(-l.points)),
        l.names.length > 0 && h('span', { class: 'ch-nl' }, ...names(l.names)))))),
      h('p', { class: 'ch-more', 'data-n': s.more, hidden: s.more <= 0 }, `+ ${s.more} mục khác`),
      pair.length ? h('div', { class: 'ch-pair' + (pair.length < 2 ? ' one' : '') }, pair) : null];
  return h('section', { class: `ch-s ch-group ch-v4 g-${g.color}`, 'data-density': s.density || 'medium' },
    h('div', { class: 'ch-side' }, h('span', { class: 'ch-tile ch-gtile', 'aria-hidden': 'true' }, tileTxt(g.name)),
      h('h2', { class: 'ch-gname', 'aria-label': g.name }, ...words(g.name)),
      h('div', { class: 'ch-score' }, h('b', { class: 'ch-scv', 'data-v': tot, 'data-f': 'n' }, fmtNum(tot)), h('span', { class: 'ch-scu' }, 'điểm')),
      h('p', { class: 'ch-delta' }, `${fmtNum(base)} → ${fmtNum(tot)}`)),
    h('div', { class: 'ch-main' }, ...body, s.pending > 0 && h('p', { class: 'ch-pend' }, `${s.pending} điểm đang chờ xác nhận`)));
}

const chip = g => h('span', { class: `tp-chip g-${g.color}` }, g.name);
const rows = (title, sub, color, items) => ({ title, sub, color, items });
const colOf = (t, list) => h('div', { class: 'ch-col' }, h('h3', null, t), h('ol', { class: 'ch-ol' }, list));
const head = (title, big, f, sub, cls) => h('div', { class: 'tp-head' }, h('h2', { class: 'ch-h2' }, title), h('div', { class: 'tp-big' }, h('b', { class: cls, 'data-v': big, 'data-f': f }, f === 'm' ? minus(big) : plus(big)), h('span', null, sub)));

function minusSlide(s) {
  const gs = s.groups.map(x => tap(`tp-tile tp-g g-${x.group.color}${x.group.id === s.topGroup ? ' top' : ''}`, rows(`Bị trừ · ${x.group.name}`, `${x.count} lần · ${MINUS}${fmtNum(x.total)}`, x.group.color, x.items),
    h('span', { class: 'tp-gt' }, tileTxt(x.group.name)), h('span', { class: 'tp-gn' }, x.group.name.replace(/ /g, '\u00a0')), h('b', { class: 'tp-gv', 'data-v': x.total, 'data-f': 'm' }, minus(x.total)), h('span', { class: 'tp-gc' }, `${x.count} lần`)));
  const cols = [
    s.students.length && colOf('Học sinh bị trừ nhiều nhất', s.students.map((x, i) => h('li', null, tap(`tp-tile tp-row g-${x.group.color}`, rows(x.name, `${x.group.name} · ${x.count} lần · ${MINUS}${fmtNum(x.total)}`, x.group.color, x.items),
      h('b', { class: 'tp-rk' }, i + 1), h('span', { class: 'tp-who' }, nm(x.name), chip(x.group)), h('b', { class: 'ch-amt n tp-v', 'data-v': x.total, 'data-f': 'm' }, minus(x.total)), h('span', { class: 'tp-ct' }, `${x.count} lần`))))),
    s.rules.length && colOf('Nội quy hay bị vi phạm', s.rules.map((r, i) => h('li', null, tap('tp-tile tp-row', { ...rows(r.name, `${r.count} lần · ${MINUS}${fmtNum(r.total)}`, null, r.items), byStudent: true },
      h('b', { class: 'tp-rk' }, i + 1), h('span', { class: 'tp-who', title: r.name }, shortRule(r.name)), h('b', { class: 'ch-amt n tp-v', 'data-v': r.count, 'data-f': 'c' }, `${r.count} lần`), h('span', { class: 'tp-ct' }, `${MINUS}${fmtNum(r.total)}`))))),
  ].filter(Boolean);
  return h('section', { class: 'ch-s ch-top tp-minus' }, head('Hay bị trừ', s.total, 'm', `${s.count} lần trừ trong tuần`, 'n'),
    h('div', { class: 'tp-gs' }, gs), cols.length ? h('div', { class: 'ch-cols' + (cols.length < 2 ? ' one' : '') }, cols) : null);
}

function plusSlide(s) {
  const cols = [
    colOf('Nhiều điểm cộng nhất', s.students.map((x, i) => h('li', null, tap(`tp-tile tp-row g-${x.group.color}`, rows(x.name, `${x.group.name} · ${x.count} lần · ${fmtPts(x.total)}`, x.group.color, x.items),
      h('b', { class: 'tp-rk' }, i + 1), h('span', { class: 'tp-who' }, nm(x.name), chip(x.group)), h('b', { class: 'ch-amt p tp-v', 'data-v': x.total, 'data-f': 'p' }, plus(x.total)), h('span', { class: 'tp-ct' }, `${x.count} lần`))))),
    s.active.length && colOf('Được ghi nhận nhiều lần nhất', s.active.map((x, i) => h('li', null, tap(`tp-tile tp-row g-${x.group.color}`, rows(x.name, `${x.group.name} · ${x.count} lần · ${fmtPts(x.total)}`, x.group.color, x.items),
      h('b', { class: 'tp-rk' }, i + 1), h('span', { class: 'tp-who' }, nm(x.name), chip(x.group)), h('b', { class: 'ch-amt p tp-v', 'data-v': x.count, 'data-f': 'c' }, `${x.count} lần`), h('span', { class: 'tp-ct' }, plus(x.total)))))),
  ].filter(Boolean);
  return h('section', { class: 'ch-s ch-top tp-plus' }, head('Bạn nổi bật', s.total, 'p', `${s.count} lần cộng trong tuần`, 'p'),
    h('div', { class: 'ch-cols' + (cols.length < 2 ? ' one' : '') }, cols));
}

export function renderSlide(s) {
  return s.type === 'title' ? titleSlide(s) : s.type === 'group' ? groupSlide(s) : s.type === 'minus' ? minusSlide(s) : plusSlide(s);
}
