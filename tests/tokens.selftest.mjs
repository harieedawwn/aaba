// node tests/tokens.selftest.mjs : groupTag colours (--tb bg / --tf text) reach AA (≥4.5:1) for every tổ colour in light and dark.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// WCAG contrast (same maths as js/appearance.js, inlined: that module needs the DOM)
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = hex => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// COLOR_IDS from js/ui/form.js (read as text: form.js needs the DOM)
const COLOR_IDS = JSON.parse(/COLOR_IDS = (\[[^\]]*\])/.exec(readFileSync(new URL('../js/ui/form.js', import.meta.url), 'utf8'))[1].replace(/'/g, '"'));
assert.equal(COLOR_IDS.length, 8);
const css = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8');
const pick = (sel, v) => {
  const m = new RegExp(sel.replace(/[[\]().]/g, '\\$&') + '\\{[^}]*--' + v + ':(#[0-9A-Fa-f]{6})').exec(css);
  assert.ok(m, `missing ${v} for ${sel}`); return m[1];
};
let n = 0;
for (const c of COLOR_IDS) for (const [theme, sel] of [['light', `.g-${c}`], ['dark', `[data-theme=dark] .g-${c}`]]) {
  const bg = pick(sel, 'tb'), fg = pick(sel, 'tf'), r = contrast(bg, fg);
  assert.ok(r >= 4.5, `groupTag ${c} ${theme}: ${fg} on ${bg} = ${r.toFixed(2)}`); n++;
}
// Điểm danh tiles (css/attend.css): status word (--X-text) and the name (--text) on the status tint (--X-tint), light + dark
const block = sel => { const m = new RegExp(sel.replace(/[[\]]/g, '\\$&') + '\\{([^}]*)\\}').exec(css); assert.ok(m, 'missing ' + sel); return m[1]; };
const tok = (b, v) => { const m = new RegExp('--' + v + ':(#[0-9A-Fa-f]{6})').exec(b); assert.ok(m, 'missing --' + v); return m[1]; };
let a = 0;
for (const [theme, b] of [['light', block(':root')], ['dark', block(':root[data-theme=dark]')]]) for (const k of ['warn', 'neg', 'info']) {
  const bg = tok(b, k + '-tint');
  for (const fg of [tok(b, k + '-text'), tok(b, 'text')]) { const r = contrast(bg, fg); assert.ok(r >= 4.5, `attend ${k} ${theme}: ${fg} on ${bg} = ${r.toFixed(2)}`); a++; }
}
// Buổi sáng / chiều (P08): buổi colour as text on its tint, and the on-colour text on the filled switch side, light + dark
let b = 0;
for (const [theme, bl] of [['light', block(':root')], ['dark', block(':root[data-theme=dark]')]]) for (const k of ['s', 'c']) {
  const pairs = [[tok(bl, `ses-${k}`), tok(bl, `ses-${k}-tint`), 'text on tint'], [tok(bl, `ses-${k}-on`), tok(bl, `ses-${k}`), 'on-colour on fill'], [tok(bl, 'text'), tok(bl, `ses-${k}-tint`), 'body on tint']];
  for (const [fg, bg, what] of pairs) { const r = contrast(bg, fg); assert.ok(r >= 4.5, `ses-${k} ${theme} ${what}: ${fg} on ${bg} = ${r.toFixed(2)}`); b++; }
}
console.log(`tokens selftest OK (${n} tổ colour × theme pairs, ${a} Điểm danh pairs, ${b} buổi pairs ≥ 4.5:1)`);
