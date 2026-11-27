/**
 * 『内なる羅針盤』の魔法
 * リーダーシップの彩り算出ロジック
 * Scoring Model Ver.0.1
 *
 * 性格・能力・適性・フロントモードを判定するものではない。
 * 今回選択された意思に含まれる彩りを可視化する。
 */
(() => {
  'use strict';

  const VERSION = '0.1';
  const MODES = ['W', 'K', 'N', 'A'];
  const MODE_NAMES = { W: 'ワンダー', K: 'キーパー', N: 'ナーチャー', A: 'アダプター' };
  const MODE_COLORS = { W: '#ED922E', K: '#294B78', N: '#DC86A7', A: '#65B9D8' };
  const STEP_WEIGHTS = { future: 0.20, value: 0.25, action: 0.35, conflict: 0.15, firstStep: 0.05 };
  const THRESHOLD = 8;

  // 回答文へ直接ひもづけ、選択肢の並び替えによる採点ずれを防ぐ。
  const WEIGHTS = {
    futures: {
      '今の良い状態を維持したい': [0, 3, 0, 1],
      '不安定な状態を改善し、安定させたい': [0, 3, 0, 1],
      'ムレの能力を高め、もっと強くしたい': [1, 1, 2, 0],
      '規模や活動範囲を拡大したい': [3, 0, 0, 1],
      'ムレのあり方そのものを変えたい': [3, 0, 0, 1],
      '役割や規模を縮小・適正化したい': [0, 2, 0, 2],
      '他のムレと統合したい': [1, 1, 0, 2],
      '今のムレの役割を終わらせたい': [1, 1, 0, 2]
    },
    values: {
      '進む方向・目指す未来': [2, 2, 0, 0],
      '収益・業績・成果': [1, 2, 0, 1],
      '働く場所・職場環境': [0, 1, 2, 1],
      'ムレの雰囲気': [0, 0, 3, 1],
      '雇用・生活の安定': [0, 2, 2, 0],
      '心身の健康': [0, 1, 3, 0],
      '仲間同士の協力': [0, 0, 2, 2],
      '一人ひとりの成長': [1, 0, 3, 0],
      '知識・技術・専門性': [1, 2, 1, 0],
      '仕組み・ルール・効率': [0, 3, 0, 1],
      '新しい可能性': [3, 0, 0, 1],
      '環境変化への対応': [1, 0, 0, 3],
      'ムレの外部との関係': [1, 0, 1, 2]
    },
    actions: {
      'ムレが進むべき方向を示す': [2, 2, 0, 0],
      '新しい可能性を見つけ、提案する': [3, 0, 0, 1],
      '今までにないものを生み出す': [3, 1, 0, 0],
      '自ら行動して見本を示す': [1, 1, 1, 1],
      '新しいことに挑戦する': [3, 0, 0, 1],
      '目標や計画を具体化する': [1, 3, 0, 0],
      '仕組みやルールをつくる': [1, 3, 0, 0],
      '今ある仕組みを守り、改善する': [0, 3, 0, 1],
      '問題を発見し、解決する': [1, 2, 0, 1],
      '知識や技術を伝える': [0, 2, 2, 0],
      '一人ひとりの話を聴く': [0, 0, 3, 1],
      '仲間の挑戦を支える': [1, 0, 3, 0],
      'メンバーが安心できる環境をつくる': [0, 1, 3, 0],
      '人と人をつなぐ': [0, 0, 2, 2],
      '意見や利害を調整する': [0, 1, 0, 3],
      '必要な役割を引き受ける': [0, 1, 1, 2],
      'ムレの外から知識や資源を持ち帰る': [2, 0, 0, 2],
      'ムレのタメに自分自身を成長させる': [1, 1, 1, 1]
    },
    conflicts: [
      {
        '今のムレに残ってもらいたい': [0, 2, 1, 1],
        '他のムレへの異動を後押ししたい': [1, 0, 2, 1],
        '両方のムレに貢献できる方法を考えたい': [2, 0, 0, 2],
        '本人の意思を確認してから考えたい': [0, 0, 3, 1]
      },
      {
        '短期間だけ集中して目標を達成したい': [1, 2, 0, 1],
        '活動量を減らし、メンバーの健康を守りたい': [0, 1, 3, 0],
        '目標を維持しながら、仕事のやり方を変えたい': [2, 1, 0, 1],
        'メンバーと話し合って方針を決めたい': [0, 0, 2, 2]
      },
      {
        '現在の方法を維持したい': [0, 3, 0, 1],
        '新しい方法に積極的に挑戦したい': [3, 0, 0, 1],
        '小さな範囲で試してから判断したい': [1, 2, 0, 1],
        'メンバーの意見を集めて考えたい': [0, 0, 2, 2]
      },
      {
        'まず今期の成果を確実にする': [1, 2, 0, 1],
        '将来への投資を優先する': [2, 1, 1, 0],
        '目標と投資の両方を見直す': [1, 1, 0, 2],
        '関係者と優先順位を決め直す': [0, 1, 1, 2]
      },
      {
        '今のルールを守る': [0, 3, 0, 1],
        '例外として提案を進める': [3, 0, 0, 1],
        '安全に試せる新しい枠組みをつくる': [2, 2, 0, 0],
        'ルールの目的から話し合い直す': [0, 2, 0, 2]
      },
      {
        '自分が正しいと思う方向を示す': [1, 1, 1, 1],
        'メンバーが望む方向を選ぶ': [0, 0, 1, 3],
        '両方を生かす第三の道を探す': [2, 0, 0, 2],
        '互いの理由を聴いてから決める': [0, 0, 2, 2]
      }
    ],
    firstSteps: {
      'メンバーが今後やりたいことを聴く': [0, 0, 3, 1],
      'ムレの課題を一つ整理する': [0, 3, 0, 1],
      '新しい取り組みを一つ提案する': [3, 0, 0, 1],
      '自分の知識や経験を仲間に共有する': [0, 2, 2, 0],
      'メンバーが挑戦できる機会をつくる': [1, 0, 3, 0],
      '他のムレとの協力の可能性を探る': [1, 0, 1, 2]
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
      Object.entries(WEIGHTS[group]).forEach(([label, vector]) => validateVector(vector, `${group}: ${label}`));
    });
    WEIGHTS.conflicts.forEach((group, index) => {
      Object.entries(group).forEach(([label, vector]) => validateVector(vector, `conflict ${index + 1}: ${label}`));
    });
  }

  function mean(vectors) {
    if (!vectors.length) throw new Error('Empty score vectors');
    return MODES.map((_, i) => vectors.reduce((sum, vector) => sum + vector[i], 0) / vectors.length);
  }

  function combine(parts) {
    return MODES.map((_, i) => parts.reduce((sum, part) => sum + part.vector[i] * part.weight, 0));
  }

  function getVector(weightMap, answer) {
    const vector = weightMap?.[answer];
    if (!vector) throw new Error(`Unknown answer: ${answer}`);
    validateVector(vector, answer);
    return vector;
  }

  function getMean(weightMap, answers) {
    return mean(answers.map(answer => getVector(weightMap, answer)));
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
      { vector: getMean(WEIGHTS.futures, answers.futures), weight: 0.30 },
      { vector: getVector(WEIGHTS.futures, answers.futurePrimary), weight: 0.70 }
    ]);
    const value = combine([
      { vector: getMean(WEIGHTS.values, answers.values5), weight: 0.30 },
      { vector: getMean(WEIGHTS.values, answers.values2), weight: 0.70 }
    ]);
    const action = combine([
      { vector: getMean(WEIGHTS.actions, answers.actions6), weight: 0.15 },
      { vector: getMean(WEIGHTS.actions, answers.actions3), weight: 0.30 },
      { vector: getVector(WEIGHTS.actions, answers.actionPrimary), weight: 0.55 }
    ]);
    const conflict = mean(data.conflicts.map((_, index) => getVector(WEIGHTS.conflicts[index], answers.conflicts[index])));
    const firstStep = getVector(WEIGHTS.firstSteps, answers.firstStep);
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

  const descriptions = {
    W: '新しい可能性を見つけ、ムレの未来を切り拓こうとする',
    K: '仕組みや秩序を整え、ムレの基盤を強くしようとする',
    N: '仲間を育み、安心して力を発揮できるムレをつくろうとする',
    A: '状況や周囲との関係を捉え、必要な調整をしようとする'
  };

  function buildComment(result) {
    let text = 'ほっほっほ。\n\n';
    if (result.pattern === 'balanced') {
      text += 'そなたが選んだリーダーシップには、四つのモードの彩りが比較的均等に現れておるようじゃのぅ。';
    } else if (result.pattern === 'mixed') {
      const names = result.leadingModes.map(mode => MODE_NAMES[mode]).join('と');
      text += `そなたが選んだリーダーシップには、${names}の彩りが比較的濃く現れておるようじゃのぅ。`;
    } else {
      const mode = result.leadingModes[0];
      text += `そなたが選んだリーダーシップには、${MODE_NAMES[mode]}の彩りが濃く現れておるようじゃのぅ。\n\n${descriptions[mode]}意思が、今回の選択に表れておるようじゃ。`;
    }
    text += '\n\nじゃが、これはそなた自身のモードを決めるものではないぞ。今、そなたが発揮したいと考えておるリーダーシップの彩りなのじゃよ。';
    return text;
  }

  validateConfiguration();
  window.LS_COLORS = { VERSION, MODES, MODE_NAMES, MODE_COLORS, WEIGHTS, STEP_WEIGHTS, THRESHOLD, calculate, classify, roundedScores, buildComment };
})();
