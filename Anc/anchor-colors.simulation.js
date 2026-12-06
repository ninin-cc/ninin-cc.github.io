'use strict';
const assert = require('node:assert/strict');
const { QUESTIONS, CARDS, MODE_SCENES } = require('./questions');
const { anchors, modes, shuffle, baseScores, candidates, anchorResult, scoreModes } = require('./anchor-colors');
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
for (let i = 0; i < runs; i++) {
  const answers = QUESTIONS.map(() => Math.floor(Math.random() * 4));
  for (const card of CARDS) {
    const [keep, drop] = shuffle(card.options.map((_, j) => j));
    answers.push({ keep, drop });
  }
  const tieOrder = shuffle(anchors);
  const { seeking, avoidance, net } = baseScores(answers);
  const sum = object => Object.values(object).reduce((a, b) => a + b, 0);
  assert.deepEqual([sum(seeking), sum(avoidance), sum(net)], [42, 12, 30]);
  assert.deepEqual(anchorResult(answers, tieOrder).top3, candidates(answers, tieOrder).plus);
  const result = scoreModes(Array.from({ length: 3 }, () => shuffle(keys).slice(0, 2)));
  assert.equal(result.reduce((sum, mode) => sum + mode.points, 0), 9);
  assert(Math.abs(result.reduce((sum, mode) => sum + mode.share, 0) - 100) < 1e-9);
}
console.log(`${runs} runs passed: 28 anchor pairs, 8 anchor scenes + common, net 30, mode total 9, tied ranks.`);
