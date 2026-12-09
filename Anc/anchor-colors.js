'use strict';
{
  const data = typeof module !== 'undefined' ? require('./questions.js') : window.ANC_DATA;
  const anchors = Object.keys(data.ANCHORS);
  const modes = [
    { key: 'W', name: 'ワンダー', concept: '発散', color: '#ED922E', desc: '自由・発見・挑戦' },
    { key: 'K', name: 'キーパー', concept: '理合', color: '#294B78', desc: '信念・理論・規律' },
    { key: 'N', name: 'ナーチャー', concept: '感応', color: '#DC86A7', desc: '保護・調和・協調' },
    { key: 'A', name: 'アダプター', concept: '収束', color: '#65B9D8', desc: '洞察・順応・安心' }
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
  function anchorResult(answers, tieOrder = anchors) {
    const { net } = baseScores(answers);
    const sorted = [...tieOrder].sort((a, b) => net[b] - net[a]);
    const candidates = sorted.filter(key => net[key] >= net[sorted[2]]);
    const ranks = Object.fromEntries(anchors.map(key => [
      key, 1 + anchors.filter(other => net[other] > net[key]).length
    ]));
    return { candidates, ranks, net };
  }
  const modeKeys = modes.map(mode => mode.key);
  function validRanking(order) {
    return Array.isArray(order) && order.length === modeKeys.length &&
      new Set(order).size === modeKeys.length && order.every(key => modeKeys.includes(key));
  }
  function initialRanking(base, slot) {
    return [...base.slice(slot), ...base.slice(0, slot)];
  }
  function moveRankedCard(order, from, to) {
    const next = [...order];
    const [card] = next.splice(from, 1);
    next.splice(to, 0, card);
    return next;
  }
  function scoreModes(rankings) {
    const points = Object.fromEntries(modeKeys.map(key => [key, 0]));
    for (const order of rankings) {
      if (validRanking(order)) order.forEach((key, index) => { points[key] += 3 - index; });
    }
    return modes.map(mode => ({
      ...mode,
      points: points[mode.key],
      width: 100 * points[mode.key] / 12
    })).sort((a, b) => b.points - a.points);
  }
  const api = { anchors, modes, modeKeys, shuffle, baseScores, anchorResult,
    validRanking, initialRanking, moveRankedCard, scoreModes };
  if (typeof module !== 'undefined') module.exports = api;
  else window.ANC_COLORS = api;
}
