'use strict';
const assert = require('node:assert/strict');
const { QUESTIONS, CARDS, MODE_SCENES } = require('./questions');
const { anchors, modes, shuffle, baseScores, candidates, anchorResult, scoreModes, scoreResponseModes } = require('./anchor-colors');
const runs = Number(process.argv[2] || 100000);
assert(Number.isSafeInteger(runs) && runs > 0);
const keys = modes.map(mode => mode.key);
assert.deepEqual(Object.keys(MODE_SCENES).sort(), [...anchors, 'common'].sort());
for (const scene of Object.values(MODE_SCENES)) {
  assert.deepEqual(Object.keys(scene.options), keys);
  assert(Object.values(scene.options).every(Boolean));
}
assert.equal(QUESTIONS.length, 8);
assert.equal(CARDS.length, 6);
const groups = [...QUESTIONS.map(q => [q.typeA, q.typeB]), ...CARDS.map(q => q.options.map(([key]) => key))];
assert.equal(new Set(groups.flatMap(g => g.flatMap((key, i) =>
  g.slice(i + 1).map(other => [key, other].sort().join(':'))))).size, 28);
const fixture = scoreModes([['W', 'K'], ['K', 'N'], ['N', 'A']]);
assert.deepEqual(fixture.map(mode => [mode.points, mode.rank]), [[2, 3], [3, 1], [3, 1], [1, 4]]);
const expected = [
  'W WA NNNK W K A K A W K KKKNN KKNNN W N W A',
  'W KN NA AAAK W K A W A A W W A W KNNN K K W KN K K KA W W'
].join(' ').split(' ');
const cues = [
  ...QUESTIONS.flatMap(q => [q.modeA, q.modeB]),
  ...CARDS.flatMap(q => q.options.map(option => option[2]))
];
assert.equal(cues.length, 40);
cues.forEach((cue, i) => {
  assert.deepEqual(keys.map(key => cue[key] || 0), keys.map(key =>
    [...expected[i]].filter(letter => letter === key).length / expected[i].length));
  assert.equal(Object.values(cue).reduce((a, b) => a + b, 0), 1);
});
const shares = (answers, scenes = []) =>
  scoreResponseModes(answers, scenes).map(mode => mode.share);
const near = (actual, expected) =>
  actual.forEach((value, i) => assert(Math.abs(value - expected[i]) < 1e-9));
const ab = (id, value) => Object.assign([], { [id - 1]: value });
near(shares(ab(3, 2)), [0, 200 / 3, 0, 100 / 3]);
near(shares(ab(5, 3)), [100, 0, 0, 0]);
near(shares(ab(5, 2)), [200 / 3, 100 / 3, 0, 0]);
near(shares(ab(5, 1)), [100 / 3, 200 / 3, 0, 0]);
near(shares(ab(5, 0)), [0, 100, 0, 0]);
near(shares(ab(6, 3)), [0, 60, 40, 0]);
near(shares(ab(6, 2)), [0, 160 / 3, 140 / 3, 0]);
near(shares(ab(6, 1)), [0, 140 / 3, 160 / 3, 0]);
near(shares(ab(6, 0)), [0, 40, 60, 0]);
assert.notDeepEqual(shares(ab(3, 2)), shares(ab(3, 1)));
assert.notDeepEqual(baseScores(ab(3, 2)), baseScores(ab(3, 1)));
const card = (keep, drop) => Object.assign([], { 8: { keep, drop } });
near(shares(card(3, 1)), [0, 20, 0, 80]);
near(shares(card(3, 0)), [0, 25, 0, 75]);
assert.notDeepEqual(baseScores(card(3, 1)), baseScores(card(3, 0)));
const scenes = [['W', 'K'], ['K', 'N'], ['N', 'A']];
near(shares([], scenes), [200 / 9, 300 / 9, 300 / 9, 100 / 9]);
assert.notDeepEqual(shares([], scenes), shares([], [['K', 'W'], ...scenes.slice(1)]));

const seed = 20261207;
let randomState = seed;
function random() {
  randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
  return randomState / 2 ** 32;
}
const totals = Object.fromEntries(['Q1–8', 'Q9–14', 'Q16–18', 'Total']
  .map(part => [part, { share: [0, 0, 0, 0], first: [0, 0, 0, 0] }]));
function count(part, values) {
  const max = Math.max(...values);
  const leaders = values.filter(value => Math.abs(value - max) < 1e-9).length;
  values.forEach((value, i) => {
    totals[part].share[i] += value;
    if (Math.abs(value - max) < 1e-9) totals[part].first[i] += 1 / leaders;
  });
}
for (let i = 0; i < runs; i++) {
  const answers = QUESTIONS.map(() => Math.floor(random() * 4));
  for (const card of CARDS) {
    const [keep, drop] = shuffle(card.options.map((_, j) => j), random);
    answers.push({ keep, drop });
  }
  const tieOrder = shuffle(anchors, random);
  const { seeking, avoidance, net } = baseScores(answers);
  const sum = object => Object.values(object).reduce((a, b) => a + b, 0);
  assert.deepEqual([sum(seeking), sum(avoidance), sum(net)], [42, 12, 30]);
  assert.deepEqual(anchorResult(answers, tieOrder).top3, candidates(answers, tieOrder).plus);
  const scenes = Array.from({ length: 3 }, () => shuffle(keys, random).slice(0, 2));
  const result = scoreModes(scenes);
  count('Q1–8', shares(answers.slice(0, 8)));
  count('Q9–14', shares([...Array(8), ...answers.slice(8)]));
  count('Q16–18', shares([], scenes));
  const total = shares(answers, scenes);
  assert(Math.abs(total.reduce((sum, value) => sum + value, 0) - 100) < 1e-9);
  count('Total', total);
  assert.equal(result.reduce((sum, mode) => sum + mode.points, 0), 9);
  assert(Math.abs(result.reduce((sum, mode) => sum + mode.share, 0) - 100) < 1e-9);
}
console.log(`${runs} runs passed: 28 anchor pairs, 8 anchor scenes + common, net 30, mode total 9, tied ranks.`);

console.log('Seed:', seed, 'Mode order:', keys.join(' '));
for (const [part, values] of Object.entries(totals)) {
  console.log(part, 'mean share', values.share.map(sum => (sum / runs).toFixed(2)).join(' '),
    'first rate', values.first.map(sum => (100 * sum / runs).toFixed(2)).join(' '));
}
