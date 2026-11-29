// #/diemdanh[/:date] — Điểm danh: tabs Hôm nay | Thống kê. Spec: docs/spec/attendance.md.
import { h, put } from '../ui/dom.js';
import * as store from '../data/store.js';
import { skeletonCards } from '../ui/components.js';
import { validIso, today, classDayOn, roster } from './logic.js';
import { dateNav } from './head.js';
import { dayView } from './day.js';
import { statsView } from './stats.js';
import { attendCss } from './card.js';

const TK = 'aaba.att.tab';
export default function attend({ params }) {
  attendCss();
  const now = today(), p = params?.[0];
  const ctx = { date: classDayOn(validIso(p) && p <= now ? p : now), S: {} };
  let tab = 'day'; try { if (sessionStorage.getItem(TK) === 'stats') tab = 'stats'; } catch {}
  let day = null, stv = null;
  const nav = dateNav({ ids: () => (ctx.S.roster || []).map(s => s.id), onDate: d => { ctx.date = d; nav.set(d); day?.setDate(d); history.replaceState(null, '', '#/diemdanh/' + d); } });
  nav.set(ctx.date);
  const seg = h('div', { class: 'seg att-tabs', role: 'group', 'aria-label': 'Điểm danh' });
  const body = h('div', null, skeletonCards(3));
  const el = h('div', { class: 'view att' },
    h('header', { class: 'hdr att-hdr' }, h('div', { class: 'hdr-main' }, h('h1', null, 'Điểm danh'))),
    seg, h('div', { class: 'att-navbox' }, nav.el), body);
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
    if (first) paint(); else tab === 'day' ? day?.setData() : stv?.setData();
  };
  const subs = ['config', 'groups', 'students', 'rules'].map(c => store.on(c, v => { S[c] = v; ready(); }));
  paint();
  return { el, destroy: () => { subs.forEach(u => u()); day?.destroy(); stv?.destroy(); } };
}
