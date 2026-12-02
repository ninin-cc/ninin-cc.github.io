'use strict';
{
  const data = typeof module !== 'undefined' ? require('./questions.js') : window.ANC_DATA;
  const anchors = Object.keys(data.ANCHORS);
  const modes = [
    { name: 'ワンダー', color: '#ED922E', label: 'オレンジ', desc: '自由・発見・挑戦をひらく' },
    { name: 'キーパー', color: '#294B78', label: 'ネイビー', desc: '信念・理論・規律を実行へ移す' },
    { name: 'ナーチャー', color: '#DC86A7', label: 'ピンク', desc: '保護・協調・安心を育む' },
    { name: 'アダプター', color: '#65B9D8', label: '水色', desc: '洞察・適応・安全を整える' }
  ];
  const vectors = {
    EC: [3, 0, 0, 1], CH: [3, 1, 0, 0], AU: [2, 2, 0, 0], TF: [0, 1, 0, 3],
    GM: [0, 3, 1, 0], SV: [0, 1, 3, 0], LS: [0, 0, 3, 1], SE: [0, 0, 1, 3]
  };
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
    data.QUESTIONS.forEach(({ id, typeA, typeB }) => {
      const a = answers[id - 1];
      if (!Number.isInteger(a) || a < 0 || a > 3) return;
      scores[typeA] += a;
      scores[typeB] += 3 - a;
    });
    data.CARDS.forEach(({ id, options }) => {
      const option = options[answers[id - 1]];
      if (option) scores[option[0]] += 3;
    });
    return scores;
  }
  function rank(scores, tieOrder = anchors) {
    return [...tieOrder].sort((a, b) => scores[b] - scores[a]);
  }
  function candidates(answers, tieOrder) {
    const sorted = rank(baseScores(answers), tieOrder);
    return { plus: sorted.slice(0, 3), minus: sorted.slice(-3).reverse() };
  }
  function palette(weights) {
    const sums = modes.map((_, i) => anchors.reduce((sum, key) => sum + (weights[key] || 0) * vectors[key][i], 0));
    const total = sums.reduce((a, b) => a + b, 0);
    return sums.map(sum => total ? 100 * sum / total : 0);
  }
  function classify(shares) {
    const order = modes.map((_, i) => i).sort((a, b) => shares[b] - shares[a]);
    if (shares[order[0]] - shares[order[3]] <= 8) return { kind: 'balanced', leaders: [] };
    const leaders = order.filter(i => shares[order[0]] - shares[i] <= 4);
    return { kind: leaders.length === 1 ? 'single' : 'mixed', leaders };
  }
  function calculate(answers, plus, minus, tieOrder) {
    const seeking = baseScores(answers);
    plus.forEach((key, index) => { seeking[key] += index === 0 ? 3 : 2; });
    const finalScores = { ...seeking, [minus]: seeking[minus] - 2 };
    const sorted = rank(finalScores, tieOrder);
    const bottom1 = sorted.at(-1);
    const avoidance = { [minus]: 1 };
    avoidance[bottom1] = 1;
    const sought = palette(seeking);
    const avoided = palette(avoidance);
    const profile = classify(sought);
    const opposite = classify(avoided);
    const contrast = !profile.leaders.length || !opposite.leaders.length ? 'balanced' :
      profile.leaders.some(i => opposite.leaders.includes(i)) ? 'overlap' : 'contrast';
    const relation = !profile.leaders.length
      ? (opposite.leaders.length ? 'sought_balanced' : 'both_balanced')
      : (opposite.leaders.length ? contrast : 'avoided_balanced');
    return { top3: sorted.slice(0, 3), bottom1, finalScores, sought, avoided, profile, opposite, contrast, relation };
  }
  function comment(result) {
    const colors = profile => profile.leaders.map(i => modes[i].label).join('と');
    const lead = result.profile.leaders.length
      ? `おぬしが求める働き方には、${colors(result.profile)}の彩りが${result.profile.kind === 'mixed' ? '重なって現れて' : 'ひときわ濃く現れて'}おるようじゃ。`
      : 'おぬしが求める働き方には、四つの彩りが比較的均等に混ざっておるようじゃ。';
    const avoided = colors(result.opposite);
    const readings = {
      both_balanced: '避けたい場面にも、四つの彩りが比較的均等に混ざっておる。色を一つに絞らず、どの言葉に心が動いたかを見返してみるとよいぞ。',
      avoided_balanced: '一方、避けたい場面は一つの彩りに偏っておらぬ。どんな条件が重なると息苦しくなるか、選んだ言葉に耳を澄ませてみようかのぅ。',
      sought_balanced: `避けたい場面には、${avoided}の彩りが目立つのじゃ。どんな働き方ならその息苦しさを減らせるか、考えてみるとよいぞ。`,
      overlap: `避けたい場面には、${avoided}の彩りが出ておる。同じ彩りの中でも、望む形と望まぬ形の境目がはっきりしておるようじゃ。`,
      contrast: `避けたい場面には、${avoided}の彩りが出ておる。求める彩りとの違いを手がかりに、どんな環境で働きたいか考えてみようかのぅ。`
    };
    return `${lead}\n\n${readings[result.relation]}`;
  }
  const api = { anchors, modes, vectors, shuffle, baseScores, candidates, calculate, comment };
  if (typeof module !== 'undefined') module.exports = api;
  else window.ANC_COLORS = api;
}
