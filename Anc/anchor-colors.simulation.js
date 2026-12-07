'use strict';
const assert = require('node:assert/strict');
const { QUESTIONS, CARDS, MODE_SCENES } = require('./questions');
const { anchors, modeKeys, baseScores, anchorResult, validRanking, initialRanking, moveRankedCard, scoreModes } = require('./anchor-colors');
assert.deepEqual(QUESTIONS.map(({ id }) => id), [1, 2, 3, 4]);
assert.deepEqual(CARDS.map(({ id }) => id), [5, 6, 7, 8]);
assert.deepEqual(QUESTIONS.flatMap(q => [q.typeA, q.typeB]).sort(), [...anchors].sort());
for (const block of [CARDS.slice(0, 2), CARDS.slice(2)]) {
  assert.deepEqual(block.flatMap(q => q.options.map(([key]) => key)).sort(), [...anchors].sort());
}
for (const first of CARDS.slice(0, 2)) {
  for (const second of CARDS.slice(2)) {
    const overlap = first.options.filter(([key]) => second.options.some(([other]) => key === other));
    assert(overlap.length > 0 && overlap.length < 4);
  }
}
assert.deepEqual(anchorResult([]).candidates, anchors);
assert(anchors.every(key => anchorResult([]).ranks[key] === 1));
const answers = [0, 0, 0, 0, ...Array.from({ length: 4 }, () => ({ keep: 0, drop: 1 }))];
const result = anchorResult(answers);
assert(result.candidates.length > 3);
assert.equal(result.net[result.candidates[2]], result.net[result.candidates[3]]);
const oneCard = [];
oneCard[4] = { keep: 0, drop: 1 };
const { net } = baseScores(oneCard);
assert.deepEqual(CARDS[0].options.map(([key]) => net[key]), [3, -2, 0, 0]);
const score = orders => Object.fromEntries(scoreModes(orders).map(mode => [mode.key, mode.points]));
const defaults = modeKeys.map((_, slot) => initialRanking(modeKeys, slot));
for (const [index, key] of modeKeys.entries()) {
  assert.equal(new Set(defaults.map(order => order[index])).size, 4);
  assert(defaults[index].includes(key));
}
assert.deepEqual(score(defaults), { W: 6, K: 6, N: 6, A: 6 });
assert.deepEqual(score(Array(4).fill(modeKeys)), { W: 12, K: 8, N: 4, A: 0 });
assert.equal(scoreModes(Array(4).fill(modeKeys)).at(-1).width, 0);
assert.equal(scoreModes(defaults)[0].width, 50);
assert.deepEqual(moveRankedCard(modeKeys, 3, 0), ['A', 'W', 'K', 'N']);
assert.deepEqual(moveRankedCard(modeKeys, 0, 3), ['K', 'N', 'A', 'W']);
assert(!validRanking(['W', 'W', 'N', 'A']));
let branches = 0;
anchors.forEach((first, i) => {
  for (const second of anchors.slice(i + 1)) {
    for (const key of [first, second, 'marketOpening', 'marketReview']) {
      const scene = MODE_SCENES[key];
      assert(scene.title && scene.prompt);
      assert.deepEqual(Object.keys(scene.options), modeKeys);
      assert(Object.values(scene.options).every(Boolean));
    }
    branches++;
  }
});
assert.equal(branches, 28);
console.log('13-question data, anchor coverage and ties, 28 branches, reorder and 24-point totals passed.');
