// Điểm danh outside its page: lazy stylesheet, home card "Điểm danh hôm nay", Tôi card "Chuyên cần".
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import * as store from '../data/store.js';
import { can } from '../session.js';
import { today, isClassDay, summary, roster, monthOf, stats, shortDay, STATUSES, SHORT } from './logic.js';
import { SES, SES_LABEL, SES_LOW, SES_ICON, sesNow, sesList } from './ses.js';
import { markBadge } from './grid.js';

// css/attend.css, inserted before appearance.css so Liquid Glass (loaded last) still wins
export function attendCss() {
  if (document.querySelector('link[data-att]')) return;
  const l = h('link', { rel: 'stylesheet', href: 'css/attend.css', 'data-att': '' });
  const ap = document.querySelector('link[href$="appearance.css"]');
  ap ? ap.before(l) : document.head.append(l);
}

// homeCard() -> {el, update(groups, students, config), stop()} ; el is null on Sundays.
// Shows the current buổi (VN clock; Sáng only when config.attendSes = 's'), plus a small line for the other buổi once it has been taken.
export function homeCard() {
  const d = today();
  if (!isClassDay(d)) return { el: null, update() {}, stop() {} };
  attendCss();
  const docs = { s: undefined, c: undefined }, gone = { s: false, c: false };
  let ros = null, cfg = null;
  const el = h('a', { class: 'card att-home pressable', href: '#/diemdanh' });
  const line = (doc, tot) => { const s = summary(ros, doc), marked = ros.filter(x => doc?.marks?.[x.id]);
    return { s, marked, text: !doc ? 'Chưa điểm danh' : !marked.length ? `Đủ ${tot}/${tot}` : [s.P + s.K && `Vắng ${s.P + s.K}`, s.T && `Trễ ${s.T}`].filter(Boolean).join(' · ') }; };
  const paint = () => {
    const list = sesList(cfg), cur = list.includes(sesNow()) ? sesNow() : 's', other = list.find(k => k !== cur);
    if (gone[cur]) return void (el.hidden = true);
    el.dataset.ses = cur;
    if (docs[cur] === undefined || !ros) return put(el, h('b', null, `Điểm danh buổi ${SES_LOW[cur]}`), h('span', { class: 'muted' }, '…'));
    const { s, marked, text } = line(docs[cur], ros.length), doc = docs[cur];
    const names = marked.slice(0, 3).map(x => x.name).join(', ') + (marked.length > 3 ? ` +${marked.length - 3}` : '');
    const o = other && docs[other] ? line(docs[other], ros.length) : null;
    put(el, h('div', { class: 'att-home-t' }, h('b', { class: 'att-home-h is-' + cur }, icon(SES_ICON[cur], 18), `Điểm danh buổi ${SES_LOW[cur]}`),
      h('div', { class: 'att-home-v' + (!doc ? ' warn' : marked.length ? ' gap' : ' ok') }, text), names && h('div', { class: 'muted att-home-n' }, names),
      o && h('div', { class: 'muted att-home-o' }, `${SES_LABEL[other]}: ${o.text.replace(/^Đủ /, 'đủ ').replace(/^Vắng/, 'vắng').replace(/^Trễ/, 'trễ').replace(/^Chưa/, 'chưa')}`)),
    !doc && can('attend') ? h('span', { class: 'btn btn-accent' }, 'Điểm danh') : icon('chevron', 20));
  };
  const stops = SES.map(k => store.attendWatch(d, k, x => { docs[k] = x; paint(); }, { onDenied: () => { gone[k] = true; paint(); } }));
  const tick = setInterval(paint, 60000);       // 12:00 VN: the card moves to Chiều
  paint();
  return { el, update: (groups, students, config) => { ros = roster(groups, students); cfg = config; paint(); }, stop: () => { clearInterval(tick); stops.forEach(f => f()); } };
}

// meCard(student) -> section: this month's counts + dates (one-time read, cached)
export function meCard(student) {
  attendCss();
  const mo = monthOf(today());
  const body = h('div', null, h('p', { class: 'muted' }, '…'));
  const el = h('section', { class: 'card att-me' }, h('div', { class: 'sec-h' }, h('h2', null, 'Chuyên cần'), h('a', { class: 'link', href: '#/diemdanh' }, 'Điểm danh')), body);
  store.attendRange(mo.a, mo.b).then(docs => {
    const r = stats(docs, [student]).perStudent.get(student.id);
    put(body, h('div', { class: 'att-tot' }, STATUSES.map(k => h('span', { class: `att-pillc is-${k === 'P' ? 'p' : k === 'K' ? 'k' : 't'}` }, `${SHORT[k]} ${r[k]}`))),
      h('p', { class: 'muted att-me-sub' }, `Tháng ${mo.m} · tính theo buổi`),
      r.list.length ? h('ul', { class: 'att-list' }, [...r.list].reverse().map(x => h('li', null, h('b', null, `${shortDay(x.date)} · ${SES_LABEL[x.ses || 's']}`), markBadge(x), x.n && h('span', { class: 'muted' }, x.n))))
        : h('p', { class: 'muted' }, 'Tháng này chưa vắng, chưa trễ buổi nào.'));
  }).catch(() => { el.hidden = true; });
  return el;
}
