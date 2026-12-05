import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyHistory, parseHistory, recordResult, currentStreak, formatShareCard } from './session-ledger.js';

const result = (day, won = true, moves = 4) => ({ day, start: 'cold', target: 'warm', won, moves });

test('empty and parsing handle fresh, valid, malformed, and unknown-version state', () => {
  const empty = emptyHistory();
  assert.deepEqual(parseHistory(null), empty);
  assert.deepEqual(parseHistory(JSON.stringify(empty)), empty);
  assert.deepEqual(parseHistory('{broken'), empty);
  assert.deepEqual(parseHistory(JSON.stringify({ version: 99, days: [] })), empty);
  assert.deepEqual(parseHistory(JSON.stringify({ version: 1, days: [{ day: '2025-2-03', start: 'cold', target: 'warm', won: true, moves: 4 }] })), empty);
  assert.deepEqual(parseHistory(JSON.stringify({ version: 1, days: [{ day: '2025-02-03', start: 'cold', target: 'warm', won: true, moves: 99 }] })), empty);
});

test('recordResult is immutable and keeps multiple attempts while counting a win once per day', () => {
  const first = emptyHistory();
  const loss = recordResult(first, result('2025-02-03', false, 5));
  const win = recordResult(loss, result('2025-02-03', true, 3));
  assert.deepEqual(first.days, []);
  assert.equal(loss.days.length, 1);
  assert.equal(win.days.length, 1);
  assert.equal(win.days[0].attempts.length, 2);
  assert.equal(win.days[0].won, true);
  assert.equal(win.days[0].bestMoves, 3);
  assert.equal(win.days[0].lastMoves, 3);
});

test('validates day, word, and move bounds before recording', () => {
  assert.throws(() => recordResult(emptyHistory(), result('2025-02-30')));
  assert.throws(() => recordResult(emptyHistory(), result('2025-02-03', true, 0)));
  assert.throws(() => recordResult(emptyHistory(), { ...result('2025-02-03'), target: '<script>' }));
  assert.equal(currentStreak(recordResult(emptyHistory(), result('2025-03-01')), '2025-03-04'), 0);
});

test('streaks follow adjacent UTC win-days and expire after yesterday', () => {
  const h = ['2025-03-01', '2025-03-02', '2025-03-04'].reduce((acc, day) => recordResult(acc, result(day)), emptyHistory());
  assert.equal(currentStreak(h, '2025-03-04'), 1);
  const two = recordResult(h, result('2025-03-03'));
  assert.equal(currentStreak(two, '2025-03-04'), 4);
  assert.equal(currentStreak(two, '2025-03-05'), 4);
  assert.equal(currentStreak(two, '2025-03-06'), 0);
});

test('share card is plain text and safely excludes markup', () => {
  const text = formatShareCard({ ...result('2025-02-03', true, 3), route: ['cold', 'cord', 'card', 'ward', 'warm'] });
  assert.equal(typeof text, 'string');
  assert.match(text, /Wordwell/);
  assert.match(text, /3/);
  assert.doesNotMatch(text, /<[^>]*>/);
  assert.doesNotMatch(formatShareCard({ ...result('2025-02-03'), start: '<img>' }), /<img>/);
  assert.match(text, /COLD → CORD → CARD → WARD → WARM/);
});

test('attempts retain valid routes, order by date, and clear to empty history', () => {
  const first = recordResult(emptyHistory(), { ...result('2025-02-04', false, 5), route: ['cold', 'cord'] });
  const history = recordResult(first, { ...result('2025-02-03', true, 4), route: ['cold', 'cord', 'card', 'ward', 'warm'] });
  assert.deepEqual(history.days.map((item) => item.day), ['2025-02-03', '2025-02-04']);
  assert.deepEqual(history.days[1].attempts[0].route, ['cold', 'cord']);
  assert.deepEqual(parseHistory(JSON.stringify(history)), history);
  assert.deepEqual(emptyHistory().days, []);
  assert.throws(() => recordResult(history, { ...result('2025-02-05'), route: ['cold', '<script>'] }));
});

test('static UI regressions cover outcomes, accessible views, clipboard fallback, and responsive CSS', async () => {
  const { readFile } = await import('node:fs/promises');
  const [main, html, css] = await Promise.all(['main.js', '../index.html', 'style.css'].map((file) => readFile(new URL(file, import.meta.url), 'utf8')));
  assert.match(main, /saveResult\(true\)/);
  assert.match(main, /saveResult\(false\)/);
  for (const id of ['#trail', '#trail-button', '#trail-list', '#share-button', '#share-fallback']) assert.ok(main.includes(id) || html.includes(id));
  assert.match(html, /id="trail"[^>]*aria-labelledby/);
  assert.match(html, /id="share-fallback"[^>]*readonly/);
  assert.match(css, /@media/);
  assert.match(css, /share-fallback/);
  assert.match(css, /\.trail-entry/);
});
