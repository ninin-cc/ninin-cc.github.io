'use strict';
const assert = require('node:assert/strict');
const { QUESTIONS, CARDS, ANCHOR_DESCRIPTIONS, ANCHOR_STORY_REACTIONS, ANCHOR_MINUS_REACTIONS } = require('./questions');
const { anchors, vectors, modes, shuffle, baseScores, candidates, calculate } = require('./anchor-colors');

const runs = Number(process.argv[2] || 100000);
const seed = Number(process.argv[3] || 0x414e4348) >>> 0;
assert(Number.isSafeInteger(runs) && runs > 0, 'Use a positive integer number of runs');
let rng = seed;
function random() {
  rng = (rng + 0x6d2b79f5) >>> 0;
  let value = Math.imul(rng ^ (rng >>> 15), rng | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}
assert.equal(QUESTIONS.length, 12);
assert.equal(CARDS.length, 4);
for (const key of anchors) {
  assert.equal(QUESTIONS.filter(q => q.typeA === key || q.typeB === key).length, 3, key);
  assert.equal(CARDS.flatMap(q => q.options).filter(([k]) => k === key).length, 2, key);
  assert.equal(vectors[key].reduce((a, b) => a + b), 4);
  assert(ANCHOR_DESCRIPTIONS[key]?.weakness && ANCHOR_STORY_REACTIONS[key]?.quote && ANCHOR_MINUS_REACTIONS[key]?.quote);
}
for (let mode = 0; mode < 4; mode++) assert.equal(anchors.reduce((sum, key) => sum + vectors[key][mode], 0), 8);

const stats = Object.fromEntries(anchors.map(key => [key, { base: 0, final: 0, first: 0, last: 0 }]));
const modeSums = [0, 0, 0, 0];
const singleByMode = [0, 0, 0, 0];
const profiles = { single: 0, mixed: 0, balanced: 0 };
const contrasts = { contrast: 0, overlap: 0, balanced: 0 };
for (let i = 0; i < runs; i++) {
  const answers = Array.from({ length: 16 }, () => Math.floor(random() * 4));
  const tieOrder = shuffle(anchors, random);
  const eligible = candidates(answers, tieOrder);
  const plus = shuffle(eligible.plus, random).slice(0, 2);
  const minus = eligible.minus[Math.floor(random() * 3)];
  const base = baseScores(answers);
  const r = calculate(answers, plus, minus, tieOrder);
  assert.equal(Object.values(base).reduce((a, b) => a + b), 48);
  assert.equal(Object.values(r.finalScores).reduce((a, b) => a + b), 51);
  assert(Math.abs(r.sought.reduce((a, b) => a + b) - 100) < 1e-9);
  anchors.forEach(key => { stats[key].base += base[key]; stats[key].final += r.finalScores[key]; });
  stats[r.top3[0]].first++;
  stats[r.bottom1].last++;
  r.sought.forEach((share, j) => { modeSums[j] += share; });
  profiles[r.profile.kind]++;
  if (r.profile.kind === 'single') singleByMode[r.profile.leaders[0]]++;
  contrasts[r.contrast]++;
}
const round = value => Number(value.toFixed(3));
console.log(JSON.stringify({
  runs, seed: '0x' + seed.toString(16), prng: 'Mulberry32',
  sampling: 'Independent uniform answers; uniform ordered bonus pair and minus choice; independent uniform tie-order per run',
  classification: 'balanced: max–min ≤ 8 percentage points; otherwise mixed: at least two modes within 4 points of max; otherwise single',
  anchors: Object.fromEntries(anchors.map(key => [key, {
    baseMean: round(stats[key].base / runs), finalMean: round(stats[key].final / runs),
    firstPercent: round(stats[key].first * 100 / runs), lastPercent: round(stats[key].last * 100 / runs)
  }])),
  modeMeanPercent: Object.fromEntries(modes.map((mode, i) => [mode.name, round(modeSums[i] / runs)])),
  profilePercent: Object.fromEntries(Object.entries(profiles).map(([key, count]) => [key, round(count * 100 / runs)])),
  singleByModePercent: Object.fromEntries(modes.map((mode, i) => [mode.name, round(singleByMode[i] * 100 / runs)])),
  contrastPercent: Object.fromEntries(Object.entries(contrasts).map(([key, count]) => [key, round(count * 100 / runs)]))
}, null, 2));
