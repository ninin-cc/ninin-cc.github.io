/**
 * 『内なる羅針盤』の魔法
 * リーダーシップの彩り算出ロジック
 * Scoring Model Ver.0.2
 *
 * 性格・能力・適性・フロントモードを判定するものではない。
 * 今回選択された意思に含まれる彩りを可視化する。
 */
(() => {
  'use strict';

  const VERSION = '0.2';
  const MODES = ['W', 'K', 'N', 'A'];
  const MODE_NAMES = { W: 'ワンダー', K: 'キーパー', N: 'ナーチャー', A: 'アダプター' };
  const MODE_COLORS = { W: '#ED922E', K: '#294B78', N: '#DC86A7', A: '#65B9D8' };
  const STEP_WEIGHTS = { future: 0.20, value: 0.25, action: 0.35, conflict: 0.15, firstStep: 0.05 };
  const THRESHOLD = 8;

  // 配点ベクトルの順番は [Wonder, Keeper, Nurture, Adapter]。
  // すべて安定IDへひもづけ、表示順や文言変更による採点ずれを防ぐ。
  const WEIGHTS = {
    futures: {
      future_maintain: [0, 3, 0, 1],
      future_stabilize: [0, 3, 0, 1],
      future_strengthen: [1, 1, 2, 0],
      future_expand: [3, 0, 0, 1],
      future_transform: [3, 0, 0, 1],
      future_optimize: [0, 2, 0, 2],
      future_integrate: [1, 1, 0, 2],
      future_complete: [1, 1, 0, 2]
    },
    values: {
      value_direction: [2, 2, 0, 0],
      value_results: [1, 2, 0, 1],
      value_evidence: [0, 3, 0, 1],
      value_plan_certainty: [0, 3, 0, 1],
      value_resources: [0, 1, 0, 3],
      value_work_environment: [0, 0, 1, 3],
      value_atmosphere: [0, 0, 3, 1],
      value_stability: [0, 2, 2, 0],
      value_health: [0, 1, 3, 0],
      value_cooperation: [0, 0, 2, 2],
      value_growth: [1, 0, 3, 0],
      value_expertise: [1, 2, 1, 0],
      value_systems: [0, 3, 0, 1],
      value_possibility: [3, 0, 0, 1],
      value_change_response: [1, 0, 0, 3],
      value_external_relations: [1, 0, 1, 2]
    },
    actions: {
      action_direction: [2, 2, 0, 0],
      action_propose: [3, 0, 0, 1],
      action_create: [3, 1, 0, 0],
      action_model: [1, 1, 1, 1],
      action_challenge: [3, 0, 0, 1],
      action_evidence: [0, 3, 0, 1],
      action_plan_risk: [0, 3, 0, 1],
      action_rules: [0, 3, 0, 1],
      action_improve_system: [0, 3, 0, 1],
      action_teach: [0, 1, 3, 0],
      action_listen: [0, 0, 3, 1],
      action_support_challenge: [1, 0, 3, 0],
      action_resources: [0, 1, 0, 3],
      action_environment: [0, 0, 1, 3],
      action_connect: [0, 0, 2, 2],
      action_coordinate: [0, 1, 0, 3],
      action_remove_obstacles: [1, 0, 0, 3],
      action_bring_resources: [1, 1, 0, 2]
    },
    conflicts: [
      {
        keep_member: [0, 3, 0, 1],
        support_transfer: [1, 0, 2, 1],
        prepare_transition: [0, 1, 0, 3],
        ask_member: [0, 0, 3, 1]
      },
      {
        focus_short_term: [1, 2, 0, 1],
        reduce_workload: [0, 1, 3, 0],
        redesign_environment: [0, 1, 1, 2],
        discuss_policy: [0, 0, 3, 1]
      },
      {
        keep_method: [0, 3, 0, 1],
        challenge_method: [3, 0, 0, 1],
        pilot_with_evidence: [1, 2, 0, 1],
        prepare_for_trial: [1, 0, 0, 3]
      },
      {
        secure_current_results: [0, 3, 0, 1],
        prioritize_future: [2, 1, 1, 0],
        reallocate_resources: [0, 1, 0, 3],
        reprioritize_with_evidence: [0, 2, 1, 1]
      },
      {
        keep_rule: [0, 3, 0, 1],
        advance_exception: [3, 0, 0, 1],
        plan_safe_trial: [2, 2, 0, 0],
        prepare_safe_environment: [1, 0, 0, 3]
      },
      {
        show_own_direction: [2, 2, 0, 0],
        follow_members: [0, 0, 3, 1],
        prepare_combined_path: [1, 0, 0, 3],
        listen_reasons: [0, 0, 3, 1]
      }
    ],
    firstSteps: {
      first_listen: [0, 0, 3, 1],
      first_organize_issue: [0, 3, 0, 1],
      first_gather_evidence: [0, 3, 0, 1],
      first_propose: [3, 0, 0, 1],
      first_share: [0, 1, 3, 0],
      first_support_challenge: [1, 0, 3, 0],
      first_prepare_resource: [0, 1, 0, 3],
      first_explore_cooperation: [1, 0, 1, 2]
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
    const required = [['futures', 3], ['values5', 5], ['values2', 2], ['actions6', 6], ['actions3', 3], ['conflicts', data.conflicts.length]];
    required.forEach(([key, count]) => {
      if (!Array.isArray(a[key]) || a[key].length !== count) throw new Error(`Incomplete answers: ${key}`);
      if (key !== 'conflicts' && new Set(a[key]).size !== count) throw new Error(`Duplicate answers: ${key}`);
    });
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
      { vector: getAnswerMean('futures', answers.futures, data), weight: 0.30 },
      { vector: getAnswerVector('futures', answers.futurePrimary, data), weight: 0.70 }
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
    W: '新しい可能性を見つけ、今までにないものを生み出し、ムレの未来を切り拓こうとする意思が感じられるぞ。',
    K: '情報や根拠を集め、計画を立て、ムレが確実に進めるようにしようとする意思が感じられるぞ。\n\nムレが進むタメの道筋を整えることも、大切なリーダーシップなのじゃよ。',
    N: '仲間の気持ちに関心を向け、一人ひとりの成長を支え、その力を引き出そうとする意思が感じられるぞ。',
    A: 'ムレの内外の状況を捉え、必要な環境や資源を整え、仲間が円滑に活動できるようにしようとする意思が感じられるぞ。\n\n皆が力を発揮できる環境を整えることも、大切なリーダーシップなのじゃよ。'
  };

  const MODE_SHORT = {
    W: '可能性を生み出し、未来を切り拓く働きかけ',
    K: '情報や根拠を集め、実行の道筋を確かにする働きかけ',
    N: '仲間を育み、その力を引き出す働きかけ',
    A: '必要な環境や資源を整え、活動を支える働きかけ'
  };

  function buildComment(result) {
    let text = 'ほっほっほ。\n\n';
    if (result.pattern === 'balanced') {
      text += 'そなたが選んだリーダーシップには、四つのモードの彩りが比較的均等に現れておるようじゃのぅ。\n\n可能性を生み出すこと、計画と根拠を整えること、人を育み支えること、環境を整備すること。そのどれもを組み合わせようとする意思が感じられるぞ。';
    } else if (result.pattern === 'mixed') {
      const names = result.leadingModes.map(mode => MODE_NAMES[mode]).join('と');
      const workings = result.leadingModes.map(mode => MODE_SHORT[mode]).join('と、');
      text += `そなたが選んだリーダーシップには、${names}の彩りが比較的濃く現れておるようじゃのぅ。\n\n${workings}を組み合わせようとする意思が感じられるぞ。`;
    } else {
      const mode = result.leadingModes[0];
      text += `そなたが選んだリーダーシップには、${MODE_NAMES[mode]}の彩りが濃く現れておるようじゃのぅ。\n\n${MODE_SENTENCES[mode]}`;
    }
    text += '\n\nじゃが、これはそなた自身のモードを決めるものではないぞ。\n\n今、そなたが発揮したいと考えておるリーダーシップの彩りなのじゃよ。';
    return text;
  }

  validateConfiguration();
  window.LS_COLORS = {
    VERSION, MODES, MODE_NAMES, MODE_COLORS, WEIGHTS, STEP_WEIGHTS, THRESHOLD,
    calculate, classify, roundedScores, buildComment, resolveId
  };
})();
