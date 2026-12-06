'use strict';
{
  const data = typeof module !== 'undefined' ? require('./questions.js') : window.ANC_DATA;
  const anchors = Object.keys(data.ANCHORS);
  const modes = [
    { key: 'W', name: 'ワンダー', color: '#ED922E', desc: '自由・発見・挑戦' },
    { key: 'K', name: 'キーパー', color: '#294B78', desc: '信念・理論・規律・使命' },
    { key: 'N', name: 'ナーチャー', color: '#DC86A7', desc: '保護・調和・協調' },
    { key: 'A', name: 'アダプター', color: '#65B9D8', desc: '洞察・順応・安心・安全' }
  ];
  function shuffle(values, random = Math.random) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function baseScores(answers) {
    const scores = Object.fromEntries(anchors.map(key => [key, 0]));
    const avoidance = { ...scores };
    data.QUESTIONS.forEach(({ id, typeA, typeB }) => {
      const a = answers[id - 1];
      if (!Number.isInteger(a) || a < 0 || a > 3) return;
      scores[typeA] += a;
      scores[typeB] += 3 - a;
    });
    data.CARDS.forEach(({ id, options }) => {
      const answer = answers[id - 1];
      const keep = options[answer?.keep];
      const drop = options[answer?.drop];
      if (keep) scores[keep[0]] += 3;
      if (drop && drop !== keep) avoidance[drop[0]] += 2;
    });
    const net = Object.fromEntries(anchors.map(key => [key, scores[key] - avoidance[key]]));
    return { seeking: scores, avoidance, net };
  }
  function rank(scores, tieOrder = anchors) {
    return [...tieOrder].sort((a, b) => scores[b] - scores[a]);
  }
  function candidates(answers, tieOrder) {
    const sorted = rank(baseScores(answers).net, tieOrder);
    return { plus: sorted.slice(0, 3), minus: sorted.slice(-3).reverse() };
  }
  function anchorResult(answers, tieOrder) {
    const { net } = baseScores(answers);
    const sorted = rank(net, tieOrder);
    return { top3: sorted.slice(0, 3), bottom1: sorted.at(-1), net };
  }
  function validModePicks(picks) {
    return Array.isArray(picks) && picks.length === 2 && picks[0] !== picks[1]
      && picks.every(key => modes.some(mode => mode.key === key));
  }
  function scoreModes(scenePicks) {
    const points = Object.fromEntries(modes.map(mode => [mode.key, 0]));
    for (const picks of scenePicks) {
      if (!validModePicks(picks)) continue;
      points[picks[0]] += 2;
      points[picks[1]] += 1;
    }
    return modes.map(mode => ({
      ...mode,
      points: points[mode.key],
      rank: 1 + modes.filter(other => points[other.key] > points[mode.key]).length,
      share: 100 * points[mode.key] / 9
    }));
  }
  function scoreResponseModes(answers, scenePicks, sceneWeight = 60) {
    // 前半の配分比は固定し、全体の枠だけを伸縮する。
    const earlyWeight = (100 - sceneWeight) / 2;
    const points = Object.fromEntries(modes.map(({ key }) => [key, 0]));
    function add(cues, weight) {
      for (const [key, value] of Object.entries(cues || {})) points[key] += value * weight;
    }
    for (const { id, modeA, modeB } of data.QUESTIONS) {
      const answer = answers[id - 1];
      if (!Number.isInteger(answer) || answer < 0 || answer > 3) continue;
      add(modeA, earlyWeight * answer / 24);
      add(modeB, earlyWeight * (3 - answer) / 24);
    }
    for (const { id, options } of data.CARDS) {
      const answer = answers[id - 1];
      const keep = options[answer?.keep]?.[2];
      if (!keep) continue;
      const drop = answer.keep === answer.drop ? {} : options[answer.drop]?.[2] || {};
      const contrast = Object.fromEntries(Object.entries(keep).map(([key, value]) =>
        [key, value - .25 * Math.min(value, drop[key] || 0)]));
      add(contrast, earlyWeight / 6);
    }
    // 3場面を均等に扱う。Q15・Q19はこの集計に含めない。
    for (const { key, points: score } of scoreModes(scenePicks.slice(0, 3))) {
      points[key] += sceneWeight * score / 9;
    }
    const total = Object.values(points).reduce((sum, value) => sum + value, 0);
    return modes.map(mode => ({
      ...mode, share: total ? 100 * points[mode.key] / total : 0
    }));
  }
  const api = { anchors, modes, shuffle, baseScores, candidates, anchorResult, validModePicks, scoreModes, scoreResponseModes };
  if (typeof module !== 'undefined') module.exports = api;
  else window.ANC_COLORS = api;
}
