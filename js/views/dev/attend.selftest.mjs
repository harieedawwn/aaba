// node js/views/dev/attend.selftest.mjs : the dev Điểm danh form writes only attendRules / attendSes, and only when changed.
// (attend.js imports DOM modules, so its pure helper is re-implemented check via source text)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./attend.js', import.meta.url), 'utf8');
const fn = /export function attendChanges[\s\S]*?\n}\n/.exec(src)[0].replace('export ', '');
const STATUSES = ['P', 'K', 'T'];
const attendChanges = new Function('STATUSES', fn + '; return attendChanges;')(STATUSES);
const c = { attendRules: { P: null, K: 'rK', T: 'rT' }, attendSes: 's' };
assert.equal(attendChanges(c, { P: '', K: 'rK', T: 'rT' }, 's'), null);                       // nothing changed -> no write
assert.deepEqual(attendChanges(c, { P: '', K: 'rK', T: 'rT' }, 'sc'), { attendSes: 'sc' });
assert.deepEqual(attendChanges(c, { P: 'rP', K: 'rK', T: 'rT' }, 's'), { attendRules: { P: 'rP', K: 'rK', T: 'rT' } });
assert.equal(attendChanges({}, { P: '', K: '', T: '' }, 'sc'), null);                         // defaults: no rules, both buổi
assert.deepEqual(Object.keys(attendChanges({}, { P: '', K: 'x', T: '' }, 's')).sort(), ['attendRules', 'attendSes']);
console.log('dev attend selftest OK');
