/**
 * 『内なる羅針盤』の魔法
 * リーダーシップの彩り算出ロジック
 * Scoring Model Ver.0.4
 *
 * 性格・能力・適性・フロントモードを判定するものではない。
 * 今回選択された意思に含まれる彩りを可視化する。
 */
(() => {
  'use strict';

  const VERSION = '0.4';
  const MODES = ['W', 'K', 'N', 'A'];
  const MODE_NAMES = { W: 'ワンダー', K: 'キーパー', N: 'ナーチャー', A: 'アダプター' };
  const MODE_COLOR_NAMES = { W: 'オレンジ', K: 'ネイビー', N: 'ピンク', A: '水色' };
  const MODE_COLORS = { W: '#ED922E', K: '#294B78', N: '#DC86A7', A: '#65B9D8' };
  const STEP_WEIGHTS = { future: 0.20, value: 0.25, action: 0.35, conflict: 0.15, firstStep: 0.05 };
  const THRESHOLD = 8;

  // 配点ベクトルの順番は [Wonder, Keeper, Nurture, Adapter]。
  // すべて安定IDへひもづけ、表示順や文言変更による採点ずれを防ぐ。
  const WEIGHTS = {
    futures: {
      future_expand: [3, 0, 0, 1],
      future_transform: [3, 1, 0, 0],
      future_new_value: [3, 0, 1, 0],
      future_new_field: [4, 0, 0, 0],
      future_align_principles: [0, 3, 1, 0],
      future_execute_plan: [0, 3, 0, 1],
      future_improve_performance: [1, 3, 0, 0],
      future_complete_role: [0, 4, 0, 0],
      future_cooperate: [0, 0, 3, 1],
      future_respect: [0, 1, 3, 0],
      future_growth: [1, 0, 3, 0],
      future_external_cooperation: [0, 0, 4, 0],
      future_stabilize: [0, 1, 0, 3],
      future_resources: [0, 0, 1, 3],
      future_flexible: [1, 0, 0, 3],
      future_reorganize: [0, 0, 0, 4]
    },
    values: {
      value_possibility: [4, 0, 0, 0],
      value_future: [4, 0, 0, 0],
      value_challenge: [3, 0, 0, 1],
      value_creation: [3, 0, 1, 0],
      value_expansion: [3, 1, 0, 0],
      value_principles: [0, 4, 0, 0],
      value_execution: [0, 4, 0, 0],
      value_evidence: [0, 3, 0, 1],
      value_results: [1, 3, 0, 0],
      value_expertise: [0, 3, 1, 0],
      value_trust: [0, 0, 4, 0],
      value_cooperation: [0, 0, 4, 0],
      value_respect: [0, 1, 3, 0],
      value_growth: [1, 0, 3, 0],
      value_wellbeing: [0, 0, 3, 1],
      value_observation: [1, 0, 0, 3],
      value_risk: [0, 1, 0, 3],
      value_resources: [0, 0, 1, 3],
      value_environment: [0, 0, 0, 4],
      value_stability: [0, 0, 0, 4]
    },
    actions: {
      action_discover: [4, 0, 0, 0],
      action_vision: [4, 0, 0, 0],
      action_propose: [3, 0, 1, 0],
      action_create: [3, 1, 0, 0],
      action_challenge: [3, 0, 0, 1],
      action_principles: [0, 4, 0, 0],
      action_goals: [0, 4, 0, 0],
      action_plan: [1, 3, 0, 0],
      action_progress: [0, 3, 0, 1],
      action_rules: [0, 3, 1, 0],
      action_listen: [0, 0, 4, 0],
      action_dialogue: [0, 0, 4, 0],
      action_cooperate: [0, 1, 3, 0],
      action_growth: [1, 0, 3, 0],
      action_connect: [0, 0, 3, 1],
      action_observe: [0, 0, 0, 4],
      action_risk: [0, 0, 0, 4],
      action_resources: [0, 1, 0, 3],
      action_environment: [0, 0, 1, 3],
      action_obstacles: [1, 0, 0, 3]
    },
    conflicts: [
      {
        group_open_possibility: [3, 1, 0, 0],
        group_plan_transition: [0, 3, 1, 0],
        group_dialogue: [0, 0, 3, 1],
        group_prepare_conditions: [1, 0, 0, 3]
      },
      {
        health_new_method: [3, 1, 0, 0],
        health_replan: [0, 3, 1, 0],
        health_dialogue: [0, 0, 3, 1],
        health_adjust_environment: [1, 0, 0, 3]
      },
      {
        stability_challenge: [3, 1, 0, 0],
        stability_plan_trial: [0, 3, 1, 0],
        stability_cooperate: [0, 0, 3, 1],
        stability_prepare: [1, 0, 0, 3]
      },
      {
        horizon_prioritize_future: [3, 1, 0, 0],
        horizon_replan: [0, 3, 1, 0],
        horizon_dialogue: [0, 0, 3, 1],
        horizon_reallocate: [1, 0, 0, 3]
      },
      {
        rule_advance_possibility: [3, 1, 0, 0],
        rule_revise_plan: [0, 3, 1, 0],
        rule_dialogue: [0, 0, 3, 1],
        rule_prepare_trial: [1, 0, 0, 3]
      },
      {
        will_new_direction: [3, 1, 0, 0],
        will_show_principles: [0, 3, 1, 0],
        will_dialogue: [0, 0, 3, 1],
        will_adjust_process: [1, 0, 0, 3]
      }
    ],
    firstSteps: {
      first_propose: [4, 0, 0, 0],
      first_future_idea: [3, 1, 0, 0],
      first_try_challenge: [3, 0, 0, 1],
      first_share_principles: [0, 4, 0, 0],
      first_set_plan: [1, 3, 0, 0],
      first_check_progress: [0, 3, 1, 0],
      first_listen: [0, 0, 4, 0],
      first_start_dialogue: [0, 0, 3, 1],
      first_share_experience: [1, 0, 3, 0],
      first_observe: [0, 0, 0, 4],
      first_risk: [0, 1, 0, 3],
      first_prepare_resource: [0, 0, 1, 3]
    }
  };

  function validateVector(vector, label) {
    if (!Array.isArray(vector) || vector.length !== 4 || vector.some(v => !Number.isFinite(v) || v < 0) || vector.reduce((sum, v) => sum + v, 0) !== 4) {
      throw new Error(`Invalid scoring vector: ${label}`);
    }
  }

  function validateConfiguration() {
    const stepWeightTotal = Object.values(STEP_WEIGHTS).reduce((sum, value) => sum + value, 0);
    if (Math.abs(stepWeightTotal - 1) > 1e-9) throw new Error('STEP weights must total 1');
    ['futures', 'values', 'actions', 'firstSteps'].forEach(group => {
      Object.entries(WEIGHTS[group]).forEach(([id, vector]) => validateVector(vector, `${group}: ${id}`));
    });
    WEIGHTS.conflicts.forEach((group, index) => {
      Object.entries(group).forEach(([id, vector]) => validateVector(vector, `conflict ${index + 1}: ${id}`));
    });
  }

  function mean(vectors) {
    if (!vectors.length) throw new Error('Empty score vectors');
    return MODES.map((_, i) => vectors.reduce((sum, vector) => sum + vector[i], 0) / vectors.length);
  }

  function combine(parts) {
    return MODES.map((_, i) => parts.reduce((sum, part) => sum + part.vector[i] * part.weight, 0));
  }

  function getVector(weightMap, id) {
    const vector = weightMap?.[id];
    if (!vector) throw new Error(`Unknown answer ID: ${id}`);
    validateVector(vector, id);
    return vector;
  }

  function resolveId(group, answer, data) {
    const id = data.optionIds?.[group]?.[answer];
    if (!id) throw new Error(`Unknown answer: ${answer}`);
    return id;
  }

  function getAnswerVector(group, answer, data) {
    return getVector(WEIGHTS[group], resolveId(group, answer, data));
  }

  function getAnswerMean(group, answers, data) {
    return mean(answers.map(answer => getAnswerVector(group, answer, data)));
  }

  function getConflictVector(index, answer, data) {
    const id = data.conflicts[index]?.optionIds?.[answer];
    if (!id) throw new Error(`Unknown conflict answer: ${answer}`);
    return getVector(WEIGHTS.conflicts[index], id);
  }

  function validateAnswers(a, data) {
    const required = [['futures6', 6], ['futures', 3], ['values5', 5], ['values2', 2], ['actions6', 6], ['actions3', 3], ['conflicts', data.conflicts.length]];
    required.forEach(([key, count]) => {
      if (!Array.isArray(a[key]) || a[key].length !== count) throw new Error(`Incomplete answers: ${key}`);
      if (key !== 'conflicts' && new Set(a[key]).size !== count) throw new Error(`Duplicate answers: ${key}`);
    });
    if (!a.futures.every(value => a.futures6.includes(value))) throw new Error('Invalid selected futures');
    if (!a.futures.includes(a.futurePrimary)) throw new Error('Invalid primary future');
    if (!a.values2.every(value => a.values5.includes(value))) throw new Error('Invalid selected values');
    if (!a.actions3.every(value => a.actions6.includes(value))) throw new Error('Invalid selected actions');
    if (!a.actions3.includes(a.actionPrimary)) throw new Error('Invalid primary action');
    if (!data.firstSteps.includes(a.firstStep)) throw new Error('Invalid first step');
    if (data.conflicts.length !== WEIGHTS.conflicts.length) throw new Error('Conflict scoring configuration mismatch');
  }

  function calculate(answers, data = window.LS_DATA) {
    validateAnswers(answers, data);
    const future = combine([
      { vector: getAnswerMean('futures', answers.futures6, data), weight: 0.15 },
      { vector: getAnswerMean('futures', answers.futures, data), weight: 0.30 },
      { vector: getAnswerVector('futures', answers.futurePrimary, data), weight: 0.55 }
    ]);
    const value = combine([
      { vector: getAnswerMean('values', answers.values5, data), weight: 0.30 },
      { vector: getAnswerMean('values', answers.values2, data), weight: 0.70 }
    ]);
    const action = combine([
      { vector: getAnswerMean('actions', answers.actions6, data), weight: 0.15 },
      { vector: getAnswerMean('actions', answers.actions3, data), weight: 0.30 },
      { vector: getAnswerVector('actions', answers.actionPrimary, data), weight: 0.55 }
    ]);
    const conflict = mean(data.conflicts.map((_, index) => getConflictVector(index, answers.conflicts[index], data)));
    const firstStep = getAnswerVector('firstSteps', answers.firstStep, data);
    const stepScores = { future, value, action, conflict, firstStep };
    const raw = combine(Object.entries(stepScores).map(([key, vector]) => ({ vector, weight: STEP_WEIGHTS[key] })));
    const total = raw.reduce((sum, value) => sum + value, 0);
    if (!Number.isFinite(total) || total <= 0) throw new Error('Invalid score total');
    const percentages = raw.map(value => value / total * 100);
    const scores = Object.fromEntries(MODES.map((mode, i) => [mode, percentages[i]]));
    const classified = classify(scores);
    return { version: VERSION, scores, stepScores, ...classified };
  }

  function classify(scores) {
    const ranking = MODES.map(mode => ({ mode, name: MODE_NAMES[mode], color: MODE_COLORS[mode], score: scores[mode] })).sort((a, b) => b.score - a.score);
    const highest = ranking[0].score;
    const lowest = ranking[3].score;
    const leadingModes = ranking.filter(item => highest - item.score < THRESHOLD).map(item => item.mode);
    const pattern = highest - lowest < THRESHOLD ? 'balanced' : leadingModes.length > 1 ? 'mixed' : 'single';
    return { ranking, leadingModes, pattern, gap: highest - ranking[1].score };
  }

  function roundedScores(scores) {
    const values = MODES.map((mode, index) => ({ mode, index, exact: scores[mode], floor: Math.floor(scores[mode]) }));
    let remaining = 100 - values.reduce((sum, item) => sum + item.floor, 0);
    values.sort((a, b) => (b.exact - b.floor) - (a.exact - a.floor) || a.index - b.index);
    values.slice(0, remaining).forEach(item => { item.floor += 1; });
    return Object.fromEntries(values.sort((a, b) => a.index - b.index).map(item => [item.mode, item.floor]));
  }

  const MODE_SENTENCES = {
    W: '新しい可能性を見つけ、まだ見ぬ未来を描き、ムレの未来を切り拓こうとする意思が感じられるぞ。',
    K: '理念や信念を拠り所に、実行計画を立て、決めたことを着実に進めようとする意思が感じられるぞ。',
    N: '一人ひとりとの関係を大切にし、対話と協力によって、共に進もうとする意思が感じられるぞ。',
    A: '周囲をよく観察して変化やリスクを捉え、必要な環境や資源を整備しようとする意思が感じられるぞ。'
  };

  const MODE_SHORT = {
    W: '可能性を見つけ、未来を切り拓く働きかけ',
    K: '理論や信念を、計画と実行につなぐ働きかけ',
    N: '関係を育み、協力して進む働きかけ',
    A: '状況を観察・洞察し、活動条件を整備する働きかけ'
  };

  function buildComment(result) {
    if (result.pattern === 'balanced') {
      return 'そなたが選んだリーダーシップには、オレンジ、ネイビー、ピンク、水色の彩りが比較的均等に現れておるようじゃのぅ。\n\n可能性と未来を描くこと、理論や信念を計画と実行につなぐこと、関係を育み協力すること、状況を洞察して活動条件を整備すること。そのどれもを組み合わせようとする意思が感じられるぞ。';
    } else if (result.pattern === 'mixed') {
      const names = result.leadingModes.map(mode => MODE_COLOR_NAMES[mode]).join('と');
      const workings = result.leadingModes.map(mode => MODE_SHORT[mode]).join('と、');
      return `そなたが選んだリーダーシップには、${names}の彩りが比較的濃く現れておるようじゃのぅ。\n\n${workings}を組み合わせようとする意思が感じられるぞ。`;
    }
    const mode = result.leadingModes[0];
    return `そなたが選んだリーダーシップには、${MODE_COLOR_NAMES[mode]}の彩りが濃く現れておるようじゃのぅ。\n\n${MODE_SENTENCES[mode]}`;
  }

  validateConfiguration();
  window.LS_COLORS = {
    VERSION, MODES, MODE_NAMES, MODE_COLOR_NAMES, MODE_COLORS, WEIGHTS, STEP_WEIGHTS, THRESHOLD,
    calculate, classify, roundedScores, buildComment, resolveId
  };
})();
