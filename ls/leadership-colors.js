/**
 * 『内なる羅針盤』の魔法
 * リーダーシップの彩り算出ロジック
 * Scoring Model Ver.0.6
 *
 * 性格・能力・適性・フロントモードを判定するものではない。
 * 今回選択された意思に含まれる彩りを可視化する。
 */
(() => {
  'use strict';

  const VERSION = '0.6';
  const MODES = ['W', 'K', 'N', 'A'];
  const MODE_NAMES = { W: 'ワンダー', K: 'キーパー', N: 'ナーチャー', A: 'アダプター' };
  const MODE_COLOR_NAMES = { W: 'オレンジ', K: 'ネイビー', N: 'ピンク', A: '水色' };
  const MODE_COLORS = { W: '#ED922E', K: '#294B78', N: '#DC86A7', A: '#65B9D8' };
  const STEP_WEIGHTS = { future: 0.20, value: 0.25, action: 0.35, conflict: 0.15, firstStep: 0.05 };
  const THRESHOLD = 8;
  const CONFLICT_BALANCED_THRESHOLD = 8.5;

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
    const required = [['futures6', 6], ['futures', 3], ['values6', 6], ['values2', 2], ['actions6', 6], ['actions3', 3], ['conflicts', data.conflicts.length]];
    required.forEach(([key, count]) => {
      if (!Array.isArray(a[key]) || a[key].length !== count) throw new Error(`Incomplete answers: ${key}`);
      if (key !== 'conflicts' && new Set(a[key]).size !== count) throw new Error(`Duplicate answers: ${key}`);
    });
    if (!a.futures.every(value => a.futures6.includes(value))) throw new Error('Invalid selected futures');
    if (!a.futures.includes(a.futurePrimary)) throw new Error('Invalid primary future');
    if (!a.values2.every(value => a.values6.includes(value))) throw new Error('Invalid selected values');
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
      { vector: getAnswerMean('values', answers.values6, data), weight: 0.30 },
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
    const everydayScores = normalizeVector(combine([
      { vector: stepScores.future, weight: 0.20 },
      { vector: stepScores.value, weight: 0.25 },
      { vector: stepScores.action, weight: 0.35 }
    ]));
    const conflictScores = normalizeVector(stepScores.conflict);
    const everyday = { scores: everydayScores, ...classify(everydayScores) };
    const conflictInsight = {
      scores: conflictScores,
      ...classify(conflictScores, { balancedThreshold: CONFLICT_BALANCED_THRESHOLD, leadThreshold: THRESHOLD })
    };
    const relation = everyday.pattern === 'balanced' && conflictInsight.pattern === 'balanced'
      ? 'both_balanced'
      : conflictInsight.pattern === 'balanced'
        ? 'conflict_balanced'
        : everyday.pattern === 'balanced'
          ? 'everyday_balanced'
          : conflictInsight.leadingModes.some(mode => everyday.leadingModes.includes(mode))
            ? 'aligned'
            : 'contrast';
    const insight = { everyday, conflict: conflictInsight, relation };
    return { version: VERSION, scores, stepScores, insight, ...classified };
  }

  function normalizeVector(vector) {
    const total = vector.reduce((sum, value) => sum + value, 0);
    if (!Number.isFinite(total) || total <= 0) throw new Error('Invalid insight score total');
    return Object.fromEntries(MODES.map((mode, index) => [mode, vector[index] / total * 100]));
  }

  function classify(scores, options = {}) {
    const { balancedThreshold = THRESHOLD, leadThreshold = THRESHOLD } = options;
    const ranking = MODES.map(mode => ({ mode, name: MODE_NAMES[mode], color: MODE_COLORS[mode], score: scores[mode] })).sort((a, b) => b.score - a.score);
    const highest = ranking[0].score;
    const lowest = ranking[3].score;
    const leadingModes = ranking.filter(item => highest - item.score < leadThreshold).map(item => item.mode);
    const pattern = highest - lowest < balancedThreshold ? 'balanced' : leadingModes.length > 1 ? 'mixed' : 'single';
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

  const MODE_SENTENCES_BUSINESS = {
    W: '新しい可能性を見つけ、まだ見ぬ未来を描き、ムレの未来を切り拓こうとする意思が感じられます。',
    K: '理念や信念を拠り所に、実行計画を立て、決めたことを着実に進めようとする意思が感じられます。',
    N: '一人ひとりとの関係を大切にし、対話と協力によって、共に進もうとする意思が感じられます。',
    A: '周囲をよく観察して変化やリスクを捉え、必要な環境や資源を整備しようとする意思が感じられます。'
  };

  const CONFLICT_AXIS_SHORT = {
    W: '新しい可能性',
    K: '約束した目標やルール',
    N: '仲間の健康や納得',
    A: '現場の負荷や条件'
  };

  const CONFLICT_STANCE_SINGLE = {
    W: '板挟みに直面したときは、目先の安定や評価を手放してでも、新しい可能性へ踏み出す道を選ぶ。',
    K: '板挟みに直面したときは、目の前の希望や例外よりも、約束した目標や理念・ルールを守る道を選ぶ。',
    N: '板挟みに直面したときは、成果や自分の主張を譲ってでも、仲間の健康や納得を守る道を選ぶ。',
    A: '板挟みに直面したときは、無理な拡大や性急な判断を止め、現場の負荷や条件を整える道を選ぶ。'
  };

  function colorTrend(result, business = false) {
    if (result.pattern === 'balanced') {
      return business
        ? 'あなたが選んだリーダーシップには、オレンジ、ネイビー、ピンク、水色の彩りが比較的均等に表れているようです。可能性と未来、計画と実行、関係と協力、観察と整備を組み合わせようとする意思が感じられます。'
        : 'そなたが選んだリーダーシップには、オレンジ、ネイビー、ピンク、水色の彩りが比較的均等に現れておるようじゃのぅ。可能性と未来、計画と実行、関係と協力、観察と整備。そのどれもを組み合わせようとする意思が感じられるぞ。';
    } else if (result.pattern === 'mixed') {
      const names = result.leadingModes.map(mode => MODE_COLOR_NAMES[mode]).join('と');
      const workings = result.leadingModes.map(mode => MODE_SHORT[mode]).join('と、');
      return business
        ? `あなたが選んだリーダーシップには、${names}の彩りが比較的濃く表れているようです。${workings}を組み合わせようとする意思が感じられます。`
        : `そなたが選んだリーダーシップには、${names}の彩りが比較的濃く現れておるようじゃのぅ。${workings}を組み合わせようとする意思が感じられるぞ。`;
    }
    const mode = result.leadingModes[0];
    return business
      ? `あなたが選んだリーダーシップには、${MODE_COLOR_NAMES[mode]}の彩りが濃く表れているようです。${MODE_SENTENCES_BUSINESS[mode]}`
      : `そなたが選んだリーダーシップには、${MODE_COLOR_NAMES[mode]}の彩りが濃く現れておるようじゃのぅ。${MODE_SENTENCES[mode]}`;
  }

  function buildConflictStance(result) {
    const conflict = result?.insight?.conflict;
    if (!conflict || conflict.pattern === 'balanced') {
      return '板挟みに直面したときは、一つの基準に固執せず、場面ごとに守るものと引き受ける負担を見極める。';
    }
    if (conflict.pattern === 'mixed') {
      const axes = conflict.leadingModes.map(mode => CONFLICT_AXIS_SHORT[mode]).join('と');
      const scope = conflict.leadingModes.length === 2 ? 'の両方を視野に入れながら' : 'を視野に入れながら';
      return `板挟みに直面したときは、${axes}${scope}、場面ごとに守るものと引き受ける負担を見極める。`;
    }
    const mode = conflict.leadingModes?.[0] || conflict.ranking?.[0]?.mode;
    return CONFLICT_STANCE_SINGLE[mode] || '板挟みに直面したときは、一つの基準に固執せず、場面ごとに守るものと引き受ける負担を見極める。';
  }

  function buildComment(result, context = {}) {
    const business = context.theme === 'business';
    const paragraphs = [colorTrend(result, business)];
    const relation = result?.insight?.relation;
    const everydayColors = result?.insight?.everyday?.leadingModes?.map(mode => MODE_COLOR_NAMES[mode]).join('と');
    const conflictColors = result?.insight?.conflict?.leadingModes?.map(mode => MODE_COLOR_NAMES[mode]).join('と');
    if (relation === 'both_balanced') {
      paragraphs.push(business ? '未来・価値・働きかけでも、葛藤の中でも、一つの彩りに偏らず、幅広く見極めようとしているようです。' : '未来・価値・働きかけでも、葛藤の中でも、一つの彩りに偏らず幅広く見極めようとしておるようじゃ。');
    } else if (relation === 'conflict_balanced') {
      paragraphs.push(business ? '葛藤の中では一つの彩りに偏らず、場面ごとに守るものを見極めようとしているようです。' : '葛藤の中では一つの彩りに偏らず、場面ごとに守るものを見極めようとしておるようじゃ。');
    } else if (relation === 'everyday_balanced') {
      paragraphs.push(business ? `未来・価値・働きかけでは4つの彩りを幅広く選んでいますが、葛藤の場面では${conflictColors}の彩りを守ろうとしているようです。` : `未来・価値・働きかけでは4つの彩りを幅広く選んでおるが、いざ葛藤の場面になると${conflictColors}の彩りを守ろうとしておるようじゃ。`);
    } else if (relation === 'aligned') {
      paragraphs.push(business ? '未来・価値・働きかけについての選択と、葛藤の中で守ろうとしたものには、同じ彩りが通っているようです。' : '未来・価値・働きかけについての選択と、葛藤の中で守ろうとしたものには、同じ彩りが通っておるようじゃ。');
    } else if (relation === 'contrast') {
      paragraphs.push(business ? `未来・価値・働きかけについての選択には${everydayColors}の彩りが、葛藤の中での判断には${conflictColors}の彩りが表れています。その違いも、今のあなたを知る手がかりになるかもしれません。` : `未来・価値・働きかけについての選択には${everydayColors}の彩りが、葛藤の中での判断には${conflictColors}の彩りが現れておる。その違いも、今のおぬしを知る手がかりじゃよ。`);
    }
    if (context.firstGroup && context.finalGroup && context.firstGroup !== context.finalGroup) {
      paragraphs.push(business ? `最初に選んだ「${context.firstGroup}」から、最後には「${context.finalGroup}」へと、大切にしたいムレも変化しましたね。` : `最初に選んだ「${context.firstGroup}」から、最後には「${context.finalGroup}」へと、大切にしたいムレも変化したのぅ。`);
    }
    return paragraphs.slice(0, 3).join('\n\n');
  }

  validateConfiguration();
  window.LS_COLORS = {
    VERSION, MODES, MODE_NAMES, MODE_COLOR_NAMES, MODE_COLORS, WEIGHTS, STEP_WEIGHTS, THRESHOLD, CONFLICT_BALANCED_THRESHOLD,
    calculate, classify, roundedScores, buildComment, buildConflictStance, resolveId
  };
})();
