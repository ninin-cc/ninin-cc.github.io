const fs = require('fs');
const path = require('path');
const vm = require('vm');

global.window = {};
const runs = Number(process.argv[2] || 100000);
const basePath = path.resolve(process.argv[3] || '.');
const seedInput = process.argv[4] || '0x52494553';
const parsedSeed = Number(seedInput);
if (!Number.isInteger(runs) || runs <= 0) throw new Error('runs must be a positive integer');
if (!Number.isFinite(parsedSeed)) throw new Error('seed must be a finite number');
const seed = parsedSeed >>> 0;

const questionsPath = path.join(basePath, 'questions.js');
const scoringPath = path.join(basePath, 'leadership-colors.js');
vm.runInThisContext(fs.readFileSync(questionsPath, 'utf8'), { filename: questionsPath });
vm.runInThisContext(fs.readFileSync(scoringPath, 'utf8'), { filename: scoringPath });

const data = window.LS_DATA;
const colors = window.LS_COLORS;
const modes = colors.MODES;
const steps = Object.keys(colors.STEP_WEIGHTS);
const modeObject = initial => Object.fromEntries(modes.map(mode => [mode, typeof initial === 'function' ? initial(mode) : initial]));
const round = (value, digits = 4) => {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};
const roundModeObject = (object, digits = 4) => Object.fromEntries(modes.map(mode => [mode, round(object[mode], digits)]));

function mulberry32(initialSeed) {
  let state = initialSeed >>> 0;
  return function random() {
    let t = state += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const random = mulberry32(seed);
const one = list => list[Math.floor(random() * list.length)];
const pick = (list, count) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
};

const meanVector = vectors => modes.map((_, index) => vectors.reduce((sum, vector) => sum + vector[index], 0) / vectors.length);
const combineVectors = parts => modes.map((_, index) => parts.reduce((sum, part) => sum + part.vector[index] * part.weight, 0));
const toModeObject = vector => Object.fromEntries(modes.map((mode, index) => [mode, vector[index]]));

function answerVector(group, answer) {
  const id = data.optionIds[group][answer];
  return colors.WEIGHTS[group][id];
}

function conflictVector(index, answer) {
  const id = data.conflicts[index].optionIds[answer];
  return colors.WEIGHTS.conflicts[index][id];
}

function randomAnswers() {
  const futures6 = pick(data.futures, 6);
  const futures = pick(futures6, 3);
  const values6 = pick(data.values, 6);
  const values2 = pick(values6, 2);
  const actions6 = pick(data.actions, 6);
  const actions3 = pick(actions6, 3);
  return {
    futures6,
    futures,
    futurePrimary: one(futures),
    values6,
    values2,
    actions6,
    actions3,
    actionPrimary: one(actions3),
    conflicts: data.conflicts.map(item => one(item.options)),
    firstStep: one(data.firstSteps)
  };
}

function substageVectors(answers) {
  return {
    futureBroad6: meanVector(answers.futures6.map(answer => answerVector('futures', answer))),
    futureFinal3: meanVector(answers.futures.map(answer => answerVector('futures', answer))),
    futurePrimary1: answerVector('futures', answers.futurePrimary),
    valueBroad6: meanVector(answers.values6.map(answer => answerVector('values', answer))),
    valueFinal2: meanVector(answers.values2.map(answer => answerVector('values', answer))),
    actionBroad6: meanVector(answers.actions6.map(answer => answerVector('actions', answer))),
    actionFinal3: meanVector(answers.actions3.map(answer => answerVector('actions', answer))),
    actionPrimary1: answerVector('actions', answers.actionPrimary),
    conflict6: meanVector(answers.conflicts.map((answer, index) => conflictVector(index, answer))),
    firstStep1: answerVector('firstSteps', answers.firstStep)
  };
}

function normalizedScores(stepScores, stepWeights) {
  const raw = combineVectors(Object.entries(stepScores).map(([step, vector]) => ({ vector, weight: stepWeights[step] })));
  const total = raw.reduce((sum, value) => sum + value, 0);
  return toModeObject(raw.map(value => value / total * 100));
}

const samples = modeObject(() => []);
const totals = modeObject(0);
const squares = modeObject(0);
const uniqueTop = modeObject(0);
const patterns = { single: 0, mixed: 0, balanced: 0 };
const exactTopTieCounts = {};
const leadingCombinationCounts = {};
const stepTotals = Object.fromEntries(steps.map(step => [step, modeObject(0)]));
const substageNames = [
  'futureBroad6', 'futureFinal3', 'futurePrimary1', 'valueBroad6', 'valueFinal2',
  'actionBroad6', 'actionFinal3', 'actionPrimary1', 'conflict6', 'firstStep1'
];
const substageTotals = Object.fromEntries(substageNames.map(name => [name, modeObject(0)]));
const comparisonNames = ['current', 'broadOnly', 'equalStepWeights'];
const comparisonTotals = Object.fromEntries(comparisonNames.map(name => [name, modeObject(0)]));
const comparisonSquares = Object.fromEntries(comparisonNames.map(name => [name, modeObject(0)]));
const comparisonPatterns = Object.fromEntries(comparisonNames.map(name => [name, { single: 0, mixed: 0, balanced: 0 }]));

for (let run = 0; run < runs; run += 1) {
  const answers = randomAnswers();
  const result = colors.calculate(answers, data);
  const substages = substageVectors(answers);
  const broadOnlyStepScores = {
    future: substages.futureBroad6,
    value: substages.valueBroad6,
    action: substages.actionBroad6,
    conflict: substages.conflict6,
    firstStep: substages.firstStep1
  };
  const broadOnlyScores = normalizedScores(broadOnlyStepScores, colors.STEP_WEIGHTS);
  const equalStepScores = normalizedScores(result.stepScores, Object.fromEntries(steps.map(step => [step, 1 / steps.length])));
  comparisonPatterns.current[result.pattern] += 1;
  comparisonPatterns.broadOnly[colors.classify(broadOnlyScores).pattern] += 1;
  comparisonPatterns.equalStepWeights[colors.classify(equalStepScores).pattern] += 1;

  patterns[result.pattern] += 1;
  const leadingKey = result.leadingModes.join('+');
  leadingCombinationCounts[leadingKey] = (leadingCombinationCounts[leadingKey] || 0) + 1;
  const highest = Math.max(...modes.map(mode => result.scores[mode]));
  const exactTopModes = modes.filter(mode => Math.abs(result.scores[mode] - highest) < 1e-10);
  if (exactTopModes.length === 1) uniqueTop[exactTopModes[0]] += 1;
  else {
    const tieKey = exactTopModes.join('+');
    exactTopTieCounts[tieKey] = (exactTopTieCounts[tieKey] || 0) + 1;
  }

  modes.forEach((mode, index) => {
    const value = result.scores[mode];
    totals[mode] += value;
    squares[mode] += value * value;
    samples[mode].push(value);
    steps.forEach(step => { stepTotals[step][mode] += result.stepScores[step][index] / 4 * 100; });
    substageNames.forEach(name => { substageTotals[name][mode] += substages[name][index] / 4 * 100; });
    const comparisonValues = { current: value, broadOnly: broadOnlyScores[mode], equalStepWeights: equalStepScores[mode] };
    comparisonNames.forEach(name => {
      comparisonTotals[name][mode] += comparisonValues[name];
      comparisonSquares[name][mode] += comparisonValues[name] ** 2;
    });
  });
}

function quantile(sortedValues, probability) {
  const position = (sortedValues.length - 1) * probability;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (position - lower);
}

function summaryFromTotals(totalMap, squareMap) {
  const mean = modeObject(mode => totalMap[mode] / runs);
  const standardDeviation = modeObject(mode => Math.sqrt(Math.max(0, squareMap[mode] / runs - mean[mode] ** 2)));
  return { meanPercent: roundModeObject(mean), standardDeviation: roundModeObject(standardDeviation) };
}

const distribution = {};
modes.forEach(mode => {
  const sorted = [...samples[mode]].sort((a, b) => a - b);
  distribution[mode] = {
    mean: round(totals[mode] / runs),
    standardDeviation: round(Math.sqrt(Math.max(0, squares[mode] / runs - (totals[mode] / runs) ** 2))),
    minimumObserved: round(sorted[0]),
    p05: round(quantile(sorted, 0.05)),
    p25: round(quantile(sorted, 0.25)),
    median: round(quantile(sorted, 0.50)),
    p75: round(quantile(sorted, 0.75)),
    p95: round(quantile(sorted, 0.95)),
    maximumObserved: round(sorted[sorted.length - 1])
  };
});

function poolEntries(group) {
  if (group === 'conflict') {
    return data.conflicts.flatMap((item, scenarioIndex) => item.options.map((label, optionIndex) => ({
      id: item.optionIds[label], label, vector: conflictVector(scenarioIndex, label), order: scenarioIndex * 100 + optionIndex
    })));
  }
  const dataKey = group === 'future' ? 'futures' : group === 'value' ? 'values' : group === 'action' ? 'actions' : 'firstSteps';
  const scoreKey = group === 'future' ? 'futures' : group === 'value' ? 'values' : group === 'action' ? 'actions' : 'firstSteps';
  return data[dataKey].map((label, order) => ({ id: data.optionIds[scoreKey][label], label, vector: answerVector(scoreKey, label), order }));
}

function poolAnalysis(group) {
  const entries = poolEntries(group);
  const totalsByMode = modeObject(0);
  const scoreFrequency = modeObject(() => ({ 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 }));
  const uniqueDominantOptions = modeObject(0);
  const coDominantOptions = modeObject(0);
  entries.forEach(entry => {
    const max = Math.max(...entry.vector);
    const topIndexes = entry.vector.map((value, index) => value === max ? index : -1).filter(index => index >= 0);
    entry.vector.forEach((value, index) => {
      totalsByMode[modes[index]] += value;
      scoreFrequency[modes[index]][value] += 1;
      if (topIndexes.includes(index)) coDominantOptions[modes[index]] += 1;
    });
    if (topIndexes.length === 1) uniqueDominantOptions[modes[topIndexes[0]]] += 1;
  });
  return {
    optionCount: entries.length,
    totalPoints: roundModeObject(totalsByMode, 2),
    allocationSharePercent: roundModeObject(modeObject(mode => totalsByMode[mode] / (entries.length * 4) * 100)),
    scoreFrequency,
    uniqueDominantOptionCount: uniqueDominantOptions,
    coDominantOptionCount: coDominantOptions
  };
}

const poolGroups = ['future', 'value', 'action', 'conflict', 'firstStep'];
const selectionPoolAllocation = Object.fromEntries(poolGroups.map(group => [group, poolAnalysis(group)]));
const conflictScenarioAllocation = data.conflicts.map((item, scenarioIndex) => {
  const totalsByMode = modeObject(0);
  item.options.forEach(label => conflictVector(scenarioIndex, label).forEach((value, index) => { totalsByMode[modes[index]] += value; }));
  return {
    id: item.id,
    title: item.title,
    totalPoints: roundModeObject(totalsByMode, 2),
    allocationSharePercent: roundModeObject(modeObject(mode => totalsByMode[mode] / (item.options.length * 4) * 100))
  };
});

function sortedEntries(group, modeIndex, direction = 'max') {
  const multiplier = direction === 'max' ? -1 : 1;
  return poolEntries(group).sort((a, b) => multiplier * (a.vector[modeIndex] - b.vector[modeIndex]) || a.order - b.order);
}

function extremeAnswers(modeIndex, direction = 'max') {
  const future = sortedEntries('future', modeIndex, direction);
  const value = sortedEntries('value', modeIndex, direction);
  const action = sortedEntries('action', modeIndex, direction);
  const firstStep = sortedEntries('firstStep', modeIndex, direction);
  const conflictAnswers = data.conflicts.map((item, scenarioIndex) => item.options
    .map((label, order) => ({ label, order, vector: conflictVector(scenarioIndex, label) }))
    .sort((a, b) => (direction === 'max' ? -1 : 1) * (a.vector[modeIndex] - b.vector[modeIndex]) || a.order - b.order)[0].label);
  return {
    futures6: future.slice(0, 6).map(item => item.label),
    futures: future.slice(0, 3).map(item => item.label),
    futurePrimary: future[0].label,
    values6: value.slice(0, 6).map(item => item.label),
    values2: value.slice(0, 2).map(item => item.label),
    actions6: action.slice(0, 6).map(item => item.label),
    actions3: action.slice(0, 3).map(item => item.label),
    actionPrimary: action[0].label,
    conflicts: conflictAnswers,
    firstStep: firstStep[0].label
  };
}

const theoreticalExtremaPercent = {};
const intentionalStrongModeResults = {};
modes.forEach((mode, modeIndex) => {
  const maxAnswers = extremeAnswers(modeIndex, 'max');
  const minAnswers = extremeAnswers(modeIndex, 'min');
  const maxResult = colors.calculate(maxAnswers, data);
  const minResult = colors.calculate(minAnswers, data);
  theoreticalExtremaPercent[mode] = { minimum: round(minResult.scores[mode]), maximum: round(maxResult.scores[mode]) };
  intentionalStrongModeResults[mode] = {
    scores: roundModeObject(maxResult.scores),
    pattern: maxResult.pattern,
    leadingModes: maxResult.leadingModes,
    selectedAnswers: maxAnswers
  };
});

const stepAverageCompositionPercent = Object.fromEntries(steps.map(step => [
  step,
  roundModeObject(modeObject(mode => stepTotals[step][mode] / runs))
]));
const stepWeightedContributionPercentagePoints = Object.fromEntries(steps.map(step => [
  step,
  roundModeObject(modeObject(mode => stepTotals[step][mode] / runs * colors.STEP_WEIGHTS[step]))
]));
const substageAverageCompositionPercent = Object.fromEntries(substageNames.map(name => [
  name,
  roundModeObject(modeObject(mode => substageTotals[name][mode] / runs))
]));
const comparison = Object.fromEntries(comparisonNames.map(name => [name, summaryFromTotals(comparisonTotals[name], comparisonSquares[name])]));
comparisonNames.forEach(name => {
  comparison[name].classificationPercent = Object.fromEntries(Object.entries(comparisonPatterns[name]).map(([pattern, count]) => [pattern, round(count / runs * 100)]));
});
comparison.broadOnlyMinusCurrentMean = roundModeObject(modeObject(mode => comparison.broadOnly.meanPercent[mode] - comparison.current.meanPercent[mode]));
comparison.equalStepWeightsMinusCurrentMean = roundModeObject(modeObject(mode => comparison.equalStepWeights.meanPercent[mode] - comparison.current.meanPercent[mode]));

const report = {
  modelVersion: colors.VERSION,
  simulation: {
    runs,
    prng: 'Mulberry32 (32-bit deterministic generator)',
    seedDecimal: seed,
    seedHex: `0x${seed.toString(16).toUpperCase().padStart(8, '0')}`,
    quantileMethod: 'R-7 linear interpolation: index=(n-1)p',
    standardDeviation: 'population standard deviation (divisor n)',
    answerGeneration: {
      future: `6 of ${data.futures.length} without replacement, then 3 uniformly from those 6, then 1 primary uniformly from those 3`,
      value: `6 of ${data.values.length} without replacement, then 2 uniformly from those 6`,
      action: `6 of ${data.actions.length} without replacement, then 3 uniformly from those 6, then 1 primary uniformly from those 3`,
      conflict: `1 of 4 independently and uniformly for each of ${data.conflicts.length} scenarios`,
      firstStep: `1 of ${data.firstSteps.length} uniformly`,
      excluded: 'groupFirst, directGroup, groupFinal (not scored)'
    }
  },
  modeLegend: Object.fromEntries(modes.map(mode => [mode, { name: colors.MODE_NAMES[mode], colorName: colors.MODE_COLOR_NAMES[mode] }])),
  overallDistributionPercent: distribution,
  uniqueTopPercent: roundModeObject(modeObject(mode => uniqueTop[mode] / runs * 100)),
  exactTopTiePercent: round(Object.values(exactTopTieCounts).reduce((sum, count) => sum + count, 0) / runs * 100),
  exactTopTieCombinationPercent: Object.fromEntries(Object.entries(exactTopTieCounts).sort((a, b) => b[1] - a[1]).map(([key, count]) => [key, round(count / runs * 100)])),
  classificationPercent: Object.fromEntries(Object.entries(patterns).map(([key, count]) => [key, round(count / runs * 100)])),
  leadingCombinationPercent: Object.fromEntries(Object.entries(leadingCombinationCounts).sort((a, b) => b[1] - a[1]).map(([key, count]) => [key, round(count / runs * 100)])),
  stepAverageCompositionPercent,
  stepWeightedContributionPercentagePoints,
  selectionPoolAllocation,
  conflictScenarioAllocation,
  substageAverageCompositionPercent,
  factorComparison: comparison,
  theoreticalExtremaPercent,
  intentionalStrongModeResults
};

console.log(JSON.stringify(report, null, 2));
