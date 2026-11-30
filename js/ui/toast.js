import { h } from './dom.js';
import { reduced } from './anim.js';
let box;
// toast(msg, {action:{label,onClick}, duration, key}) -> dismiss(). Same `key` = replaces the earlier toast (no stacking); at most 3 visible.
const keyed = new Map();
export function toast(msg, { action, duration = 4000, key } = {}) {
  box ||= document.body.appendChild(h('div', { class: 'toasts', 'aria-live': 'polite' }));
  if (key) { keyed.get(key)?.remove(); keyed.set(key, null); }
  while (box.children.length >= 3) box.firstChild.remove();
  let timer;
  const dismiss = () => {
    clearTimeout(timer);
    if (!t.isConnected) return;
    if (reduced()) return t.remove();
    t.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 180, fill: 'forwards' }).onfinish = () => t.remove();
  };
  const t = h('div', { class: 'toast' }, h('span', null, msg),
    action && h('button', { class: 'toast-act', onclick: () => { action.onClick(); dismiss(); } }, action.label));
  box.append(t);
  if (key) keyed.set(key, t);
  timer = setTimeout(dismiss, duration);
  return dismiss;
}
