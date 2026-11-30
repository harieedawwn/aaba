// #/diemdanh[/:date[/c]] — Điểm danh: tabs Hôm nay | Thống kê; Sáng | Chiều switch on Hôm nay. Spec: docs/spec/attendance.md.
import { h, put } from '../ui/dom.js';
import * as store from '../data/store.js';
import { toast } from '../ui/toast.js';
import { skeletonCards } from '../ui/components.js';
import { validIso, today, classDayOn, roster } from './logic.js';
import { sesNow, sesList, sesPick, sesRoute, SES_LOW } from './ses.js';
import { dateNav } from './head.js';
import { sesSwitch } from './sesui.js';
import { dayView } from './day.js';
import { statsView } from './stats.js';
import { attendCss } from './card.js';

const TK = 'aaba.att.tab';
export default function attend({ params }) {
  attendCss();
  const now = today(), p = params?.[0], pc = params?.[1] === 'c';
  const date0 = classDayOn(validIso(p) && p <= now ? p : now);
  // buổi: route `/c` wins (and counts as picked); today = by the VN clock until the user picks; past days open on Sáng
  const ctx = { date: date0, ses: pc ? 'c' : date0 === now ? sesNow() : 's', S: {} };
  let picked = pc, tab = 'day', day = null, stv = null;
  try { if (sessionStorage.getItem(TK) === 'stats') tab = 'stats'; } catch {}
  const url = () => history.replaceState(null, '', '#/diemdanh/' + ctx.date + sesRoute(ctx.ses));
  const list = () => sesList(ctx.S.config);
  const view = () => { sw.paint(ctx.ses, list()); nav.set(ctx.date); day?.setView(ctx.date, ctx.ses); url(); };
  const nav = dateNav({ ids: () => (ctx.S.roster || []).map(s => s.id), config: () => ctx.S.config,
    onDate: d => { ctx.date = d; if (!picked) ctx.ses = d === today() ? sesNow() : 's'; ctx.ses = sesPick(ctx.S.config, ctx.ses); view(); } });
  const sw = sesSwitch({ onPick: k => { picked = true; if (k !== ctx.ses) { ctx.ses = k; view(); } } });
  nav.set(ctx.date);
  const seg = h('div', { class: 'seg att-tabs', role: 'group', 'aria-label': 'Điểm danh' });
  const body = h('div', null, skeletonCards(3));
  const el = h('div', { class: 'view att' },
    h('header', { class: 'hdr att-hdr' }, h('div', { class: 'hdr-main' }, h('h1', null, 'Điểm danh'))),
    seg, h('div', { class: 'att-navbox' }, sw.el, nav.el), body);
  function paint() {
    put(seg, [['day', 'Hôm nay'], ['stats', 'Thống kê']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(tab === k),
      onclick: () => { if (tab === k) return; tab = k; try { sessionStorage.setItem(TK, k); } catch {} paint(); } }, l)));
    el.querySelector('.att-navbox').hidden = tab !== 'day';
    if (!ctx.S.roster) return;
    if (tab === 'day') { day ||= dayView(ctx); put(body, day.el); day.setData(); }
    else { stv?.destroy(); stv = statsView(ctx); put(body, stv.el); }
  }
  const S = {};
  const ready = () => {
    if (!S.config || !S.groups || !S.students || !S.rules) return;
    const first = !ctx.S.roster;
    ctx.S = { config: S.config, groups: S.groups, roster: roster(S.groups, S.students), rules: S.rules };
    sw.paint(ctx.ses, list());
    if (!list().includes(ctx.ses)) { ctx.ses = 's'; nav.set(ctx.date); day?.setView(ctx.date, 's'); }   // dev turned chiều off
    if (first) paint(); else tab === 'day' ? day?.setData() : stv?.setData();
  };
  const subs = ['config', 'groups', 'students', 'rules'].map(c => store.on(c, v => { S[c] = v; ready(); }));
  // 12:00 VN while viewing today: switch to Chiều unless the user picked a buổi or a sheet is open
  const tick = setInterval(() => {
    if (tab !== 'day' || picked || ctx.date !== today() || ctx.ses === 'c' || !list().includes('c') || sesNow() !== 'c' || document.querySelector('.sheet-wrap')) return;
    ctx.ses = 'c'; view(); toast('Đã sang buổi chiều');
  }, 20000);
  sw.paint(ctx.ses, list());
  paint();
  return { el, destroy: () => { clearInterval(tick); subs.forEach(u => u()); day?.destroy(); stv?.destroy(); } };
}
