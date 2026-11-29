// Điểm danh outside its page: lazy stylesheet, home card "Điểm danh hôm nay", Tôi card "Chuyên cần".
import { h, put } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import * as store from '../data/store.js';
import { can } from '../session.js';
import { today, isClassDay, summary, roster, monthOf, stats, shortDay, STATUSES, SHORT } from './logic.js';
import { markBadge } from './grid.js';

// css/attend.css, inserted before appearance.css so Liquid Glass (loaded last) still wins
export function attendCss() {
  if (document.querySelector('link[data-att]')) return;
  const l = h('link', { rel: 'stylesheet', href: 'css/attend.css', 'data-att': '' });
  const ap = document.querySelector('link[href$="appearance.css"]');
  ap ? ap.before(l) : document.head.append(l);
}

// homeCard() -> {el, update(groups, students), stop()} ; el is null on Sundays
export function homeCard() {
  const d = today();
  if (!isClassDay(d)) return { el: null, update() {}, stop() {} };
  attendCss();
  let doc, ros = null, gone = false;
  const el = h('a', { class: 'card att-home pressable', href: '#/diemdanh' });
  const paint = () => {
    if (gone) return void (el.hidden = true);
    if (doc === undefined || !ros) return put(el, h('b', null, 'Điểm danh hôm nay'), h('span', { class: 'muted' }, '…'));
    const s = summary(ros, doc), marked = ros.filter(x => doc?.marks?.[x.id]);
    const names = marked.slice(0, 3).map(x => x.name).join(', ') + (marked.length > 3 ? ` +${marked.length - 3}` : '');
    const line = !doc ? 'Chưa điểm danh' : !marked.length ? `Đủ ${s.total}/${s.total}`
      : [s.P + s.K && `Vắng ${s.P + s.K}`, s.T && `Trễ ${s.T}`].filter(Boolean).join(' · ');
    put(el, h('div', { class: 'att-home-t' }, h('b', null, 'Điểm danh hôm nay'),
      h('div', { class: 'att-home-v' + (!doc ? ' warn' : marked.length ? ' gap' : ' ok') }, line), names && h('div', { class: 'muted att-home-n' }, names)),
    !doc && can('attend') ? h('span', { class: 'btn btn-accent' }, 'Điểm danh') : icon('chevron', 20));
  };
  const stop = store.attendWatch(d, x => { doc = x; paint(); }, { onDenied: () => { gone = true; paint(); } });
  paint();
  return { el, update: (groups, students) => { ros = roster(groups, students); paint(); }, stop };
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
      h('p', { class: 'muted att-me-sub' }, `Tháng ${mo.m}`),
      r.list.length ? h('ul', { class: 'att-list' }, [...r.list].reverse().map(x => h('li', null, h('b', null, shortDay(x.date)), markBadge(x), x.n && h('span', { class: 'muted' }, x.n))))
        : h('p', { class: 'muted' }, 'Tháng này chưa vắng, chưa trễ buổi nào.'));
  }).catch(() => { el.hidden = true; });
  return el;
}
