'use strict';
{
const DATA = window.ANC_DATA;
const COLORS = window.ANC_COLORS;
// --- 相談導線設定 ---
// 別サービスとして展開するときは、主にこのブロックを手で変更してください。
// profileText / profileUrl / profileLinkLabel は空欄のままなら保存レポートや紹介文枠に表示されません。
const CONTACT_CONFIG = {
  consultationName: 'nininキャリアルーム',
  consultationUrl: 'https://ninin-cc.github.io/',
  consultationDescription: '副業、独立、セカンドキャリアについてのご相談を得意とする男性カウンセラーと、レジリエンスや一次予防を専門とする女性カウンセラーが在籍。どちらも相談者さまを尊重するスタイルです。\nまた、自分が自然にできる役割、疲れる役割を知り、今後のキャリアに活かすアセスメント【RIESM™】も好評です。',
  profileText: '',
  profileUrl: 'https://note.com/ninin2025/n/n236a6f29ad63',
  profileLinkLabel: '自己紹介ページ'
};

const SAMPLE_REFERRAL_MEMBER = Object.freeze({
  isSample: true,
  name: 'サンプルカウンセリングルーム',
  noteID: 'sample',
  tags: ['tabelab'],
  desc: 'サンプルカウンセリングルームでは、仕事や人間関係、これからの生き方について、安心してお話しいただける時間を大切にしています。まだ言葉にならない気持ちも、無理に整理しなくて大丈夫です。今のあなたのペースに合わせて、これからの一歩を一緒に考えていきます。',
  consultationUrl: '../link.html?sample'
});



function getReferralRequestValue() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id') ||
    params.get('code') ||
    params.get('ref') ||
    params.get('amb') ||
    Array.from(params.keys()).find(name => name !== 'openExternalBrowser' && name !== 'mode') ||
    window.location.hash;
}

function getReferralAliasFromValue(value) {
  return String(value || '')
    .replace(/^[?#]/, '')
    .split('&')[0]
    .split('=')[0]
    .replace(/_/g, '-')
    .toUpperCase()
    .match(/(?:[A-Z]{1,4})-?(\d{3,4})|\b(\d{3,4})\b/i)?.slice(1).find(Boolean) || '';
}

function getReferralAliasKey(value) {
  const alias = getReferralAliasFromValue(value);
  return alias ? String(Number(alias)) : '';
}

function getReferralRequestAlias() {
  return getReferralAliasFromValue(getReferralRequestValue());
}

function normalizeReferralNoteID(value) {
  const normalized = String(value || '')
    .trim()
    .replace(/^[?#@]/, '')
    .split('&')[0]
    .split('=')[0]
    .toLowerCase();
  return /^[a-z0-9_-]+$/i.test(normalized) ? normalized : '';
}

function isExcludedReferralAlias(alias) {
  return /^9\d{3}$/.test(String(alias || ''));
}

function getReferralSource(member) {
  return [
    member.certification,
    member.certificationType,
    member.certificationNumber,
    member.riesmNumber,
    member.riesmRole,
    member.navigatorType,
    member.title,
    member.id
  ].filter(Boolean).join(' ');
}

function getReferralMemberAlias(member) {
  return getReferralAliasFromValue(getReferralSource(member));
}

function getReferralMemberNoteID(member) {
  if (member && member.noteID) return normalizeReferralNoteID(member.noteID);
  const noteUrl = member && member.links && member.links.note;
  const match = String(noteUrl || '').match(/^https?:\/\/(?:www\.)?note\.com\/([^/?#]+)/i);
  return match ? normalizeReferralNoteID(match[1]) : '';
}

function isPaidConsultationReferralAllowed(member) {
  const tags = Array.isArray(member?.tags) ? member.tags : [];
  return tags.includes('tabelab');
}

function getReferralPrimaryLink(member) {
  const links = member?.links || {};
  return member?.consultationUrl || links.consultation || '';
}

function resolveReferralMember() {
  const requestValue = getReferralRequestValue();
  const members = window.NININ_LINK_DATA || window.linkData || [];
  const requestedNoteID = normalizeReferralNoteID(requestValue);
  if (requestedNoteID === 'sample') {
    return { member: SAMPLE_REFERRAL_MEMBER, matchType: 'noteID', noteID: 'sample', alias: '' };
  }
  const noteMember = requestedNoteID ? members.find(item =>
    isPaidConsultationReferralAllowed(item) && getReferralMemberNoteID(item) === requestedNoteID
  ) : null;
  if (noteMember) {
    return { member: noteMember, matchType: 'noteID', noteID: requestedNoteID, alias: getReferralMemberAlias(noteMember) };
  }

  const alias = getReferralRequestAlias();
  if (!alias || isExcludedReferralAlias(alias)) return null;
  const certificationMember = members.find(item => getReferralAliasKey(getReferralMemberAlias(item)) === getReferralAliasKey(alias));
  if (!certificationMember || !isPaidConsultationReferralAllowed(certificationMember)) return null;
  return { member: certificationMember, matchType: 'certification', noteID: getReferralMemberNoteID(certificationMember), alias };
}

function applyMemberReferralContactConfig() {
  const referral = resolveReferralMember();
  if (!referral) return;
  const { member, matchType, noteID, alias } = referral;

  const cardUrl = alias ? '../touroku.html?' + encodeURIComponent(alias) : '';
  const profileUrl = matchType === 'noteID' && noteID ? '../link.html?' + encodeURIComponent(noteID) : cardUrl;
  const memberPageUrl = noteID ? '../link.html?' + encodeURIComponent(noteID) : profileUrl;
  const primaryUrl = getReferralPrimaryLink(member) || memberPageUrl || CONTACT_CONFIG.consultationUrl;
  const sourceLabel = member.certification || 'たべラボメンバー';
  Object.assign(CONTACT_CONFIG, {
    consultationName: member.name || CONTACT_CONFIG.consultationName,
    consultationUrl: primaryUrl,
    consultationDescription: member.linkDesc || member.ambassadorDesc || member.desc || CONTACT_CONFIG.consultationDescription,
    profileText: member.certification
      ? sourceLabel + '。たべラボメンバーとして、この相談アプリで相談先として表示されています。'
      : 'たべラボメンバーとして、この相談アプリで相談先として表示されています。',
    profileUrl,
    profileLinkLabel: matchType === 'noteID' ? 'プロフィール' : '認定カード / プロフィール',
    ctaLabel: (member.name || CONTACT_CONFIG.consultationName) + 'へ向かう'
  });
}

applyMemberReferralContactConfig();

// PDF/画像レポート最下部の著作表記リンク先。相談先を変えてもここは ninin HP のままにします。
const NININ_HOME_URL = 'https://ninin-cc.github.io/';

const app = document.querySelector('#app');
const title = document.title;
const key = 'ninin-career-anchor-v1';
const COLOR_GRAPH_MIN = -10;
const COLOR_GRAPH_MAX = 50;
const graphWidth = value => 100 * (Math.min(COLOR_GRAPH_MAX, Math.max(COLOR_GRAPH_MIN, value)) - COLOR_GRAPH_MIN) /
  (COLOR_GRAPH_MAX - COLOR_GRAPH_MIN);
const colorHeading = 'RIESM™ CAREER ANCHOR COLORS';
const makeStoryImages = () => Object.fromEntries(
  COLORS.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).map((image, index) => [COLORS.anchors[index], image])
);
const fresh = () => ({
  uiTheme: 'story', answers: Array(16).fill(null), plus: [], minus: '',
  tieOrder: COLORS.shuffle(COLORS.anchors), declaration: '', resume: 0, storyImages: makeStoryImages()
});
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.answers?.length === 16 && new Set(saved.tieOrder).size === 8 &&
        COLORS.anchors.every(k => saved.tieOrder.includes(k)) &&
        Array.isArray(saved.plus) && typeof saved.declaration === 'string') {
      const images = COLORS.anchors.map(anchor => saved.storyImages?.[anchor]);
      if (new Set(images).size !== 8 || !images.every(n => Number.isInteger(n) && n >= 1 && n <= 8)) {
        saved.storyImages = makeStoryImages();
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* Keep the migrated session in memory. */ }
      }
      return saved;
    }
  } catch { /* A restricted browser can still run the work in memory. */ }
  return fresh();
}
let state = load();
let page = 0;
let reviewing = false;
let editing = false;
let toastTimer;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
function notify(message) {
  const notice = document.querySelector('#notice');
  notice.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { notice.textContent = ''; }, 4000);
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch { notify('このブラウザでは途中保存できません。画面を閉じずに進めてください。'); }
}
const candidates = () => COLORS.candidates(state.answers, state.tieOrder);
function firstIncomplete() {
  const missing = state.answers.findIndex(value => !Number.isInteger(value) || value < 0 || value > 3);
  if (missing >= 0) return missing + 1;
  const options = candidates();
  if (state.plus.length !== 2 || new Set(state.plus).size !== 2 || !state.plus.every(k => options.plus.includes(k))) return 17;
  return options.minus.includes(state.minus) ? 19 : 18;
}
function go(target, replace = false) {
  page = Math.max(0, Math.min(Number(target) || 0, firstIncomplete()));
  if (page > 0) {
    state.resume = reviewing ? firstIncomplete() : page;
    save();
  }
  editing = false;
  history[replace ? 'replaceState' : 'pushState']({ anchorPage: page, reviewing }, '');
  render();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', event => {
  reviewing = Boolean(event.state?.reviewing);
  go(event.state?.anchorPage ?? 0, true);
});
function dialogue(who, message) {
  const character = DATA.CONFIG[who === 'haruka' ? 'char2' : 'char1'];
  return `<div class="dialogue ${who}"><img src="${esc(character.img)}" alt="" width="76" height="76"><div><strong>${esc(character.name)}</strong><p>${esc(message)}</p></div></div>`;
}
const button = (action, label, kind = '', disabled = false) =>
  `<button type="button" class="${kind}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
function dock(step, count) {
  const gauge = count === undefined ? '' : `<div class="gauge" role="status">
    <span class="diamonds" aria-hidden="true">${[0, 1].map(i => `<i class="selection-diamond${i < count ? ' is-selected' : ''}"></i>`).join('')}</span>
    <span class="sr-only">${count} / 2 選択済み</span></div>`;
  return `<div class="dock">${gauge}<div class="dock-row">${button('top', 'TOPへ戻る', 'ghost')}<span>${step}</span><span>${Math.min(page, 18)} / 18</span></div>
    <progress aria-label="ワークの進捗" max="18" value="${Math.min(page, 18)}"></progress></div>`;
}
function option(value, label, selected, detail = '') {
  return `<button type="button" class="choice" data-choice="${value}" aria-pressed="${selected}">
    <strong>${esc(label)}</strong>${detail ? `<span>${esc(detail)}</span>` : ''}</button>`;
}
function navigation(valid) {
  return `<div class="nav">${button('back', '戻る', 'ghost')}${button('next', page === 18 ? '結果を見る' : '次へ', 'primary', !valid)}</div>
    ${reviewing ? button('result', '結果画面へ戻る', 'ghost') : ''}`;
}
function siteFooter() {
  return `<footer class="site-footer">
    <p>※本アプリは医療的な診断や占い、性格や能力を決めつけるものではありません。<br>仕事や暮らしで大切にしたいことに気づくための「自己理解のきっかけ」としてご活用ください。</p>
    <p>本アプリはキャリアアンカー理論を手がかりとし、現代の働き方や人間関係に合わせて設計された RIESM<span class="tm-mark">™</span> の考え方を取り入れています。</p>
    <p>© ninin consulting &amp; counseling LLC. All rights reserved.　<a href="${NININ_HOME_URL}">${NININ_HOME_URL}</a></p>
  </footer>`;
}
function top() {
  return `<section class="panel"><header class="hero">
    <div class="diamonds hero-marks" aria-hidden="true">${COLORS.modes.map(mode => `<i class="selection-diamond" style="--mark:${mode.color}"></i>`).join('')}</div>
    <p class="eyebrow">RIESM亭での語らい</p><h1>キャリアアンカー</h1><p>～心の錨を観る魔法～</p>
    </header>
    ${dialogue('refrem', '働くうえで、どうしても手放したくないものは何じゃろう。一緒に、おぬしの心の錨を観てみようかのぅ。')}
    <div class="choices definitions">
      <section class="card"><h2>『キャリアアンカー（心の錨）』とは？</h2><p>働き方を選ぶときに、これだけは手放したくないと思う価値観や、やりがいのよりどころじゃ。</p></section>
      <section class="card"><h2>このワークで観えること</h2><p>問いと物語を通して、今大切にしたい錨と、距離を置きたい働き方を見つめるのじゃ。</p></section>
    </div>
    ${dialogue('haruka', '今の自分に近いものを選んでみてくださいね。')}
    ${button('start', 'はじめる', 'primary')}
    ${state.resume > 0 ? button('resume', '続きから始める', 'ghost') : ''}
    ${siteFooter()}</section>`;
}
function question() {
  const current = state.answers[page - 1];
  if (page <= 12) {
    const q = DATA.QUESTIONS[page - 1];
    const labels = ['Aのほうが近い', 'どちらかといえばA', 'どちらかといえばB', 'Bのほうが近い'];
    return `<section class="panel"><h1>どちらが今の自分に近いですか？</h1>
      <div class="choices"><div class="parchment"><b>A</b>　${esc(q.textA)}</div><div class="parchment"><b>B</b>　${esc(q.textB)}</div></div>
      <div class="choices scale" role="group" aria-label="AとBの比較">${labels.map((label, i) =>
        `<button type="button" class="scale-button" data-choice="${3 - i}" aria-pressed="${current === 3 - i}"><span class="scale-symbols" aria-hidden="true"><i class="scale-a"></i><i class="scale-b"></i></span><span>${label}</span></button>`
      ).join('')}</div>
      ${navigation(current !== null)}</section>${dock('STEP 01　A/B比較')}`;
  }
  const q = DATA.CARDS[page - 13];
  return `<section class="panel"><h1>${esc(q.title)}</h1><p>一番近いものを1つ選んでください。</p>
    <div class="choices">${q.options.map(([, label], i) => option(i, label, current === i)).join('')}</div>
    ${navigation(current !== null)}</section>${dock('STEP 02　カード選択')}`;
}
function story() {
  const positive = page === 17;
  const options = candidates()[positive ? 'plus' : 'minus'];
  const quotes = positive ? DATA.ANCHOR_STORY_REACTIONS : DATA.ANCHOR_MINUS_REACTIONS;
  return `<section class="panel"><p class="eyebrow">辺境の町づくり · シーン ${positive ? 1 : 2}</p>
    <h1>${positive ? '「わかる」と思う言葉を2つ' : '「絶対こうは思わない」言葉を1つ'}</h1>
    ${positive ? dialogue('refrem', [DATA.STORY_INTRO_LINE, ...DATA.STORY_LINES].join('\n')) :
      dialogue('haruka', '教えてくれてありがとう！\nほかに、こんなことを言ってる人もいたよ。') +
      '<p>「自分は絶対こうは思わない」「この働き方はごめんだ」と一番強く感じる言葉を1つ選んでください。</p>'}
    <div class="choices story-choices">${options.map(k => {
      const selected = positive ? state.plus.includes(k) : state.minus === k;
      const mark = selected ? (positive ? ['①', '②'][state.plus.indexOf(k)] : '✕') : '';
      return `<button type="button" class="choice story-option${positive ? '' : ' story-minus'}" data-choice="${k}" aria-pressed="${selected}">
        <span class="story-portrait"><img src="./img/${state.storyImages[k]}.jpg" alt="">${mark ? `<b aria-hidden="true">${mark}</b>` : ''}</span>
        <span class="story-quote">${esc(quotes[k].quote)}${positive && mark ? `<span class="sr-only">選択順 ${mark}</span>` : ''}</span>
      </button>`;
    }).join('')}</div>${navigation(positive ? state.plus.length === 2 : Boolean(state.minus))}</section>
    ${dock('STEP 03　物語ボーナス', positive ? state.plus.length : undefined)}`;
}
function resultData() {
  const scores = COLORS.calculate(state.answers, state.plus, state.minus, state.tieOrder);
  const generated = `私は、仕事を選ぶとき、「${DATA.ANCHORS[scores.top3[0]].short}」という気持ちを大切にしたい。\n`
    + `「${DATA.ANCHORS[scores.top3[1]].short}」「${DATA.ANCHORS[scores.top3[2]].short}」という気持ちも、納得できる働き方を考える手がかりにしたい。\n`
    + `一方で、「${DATA.ANCHORS[scores.bottom1].expectation}」という過度な期待で息苦しさを感じたときは、無理に背負いすぎず手放してもよいと心に留めておく。`;
  return { ...scores, declaration: state.declaration || generated };
}
const reflection = '自分とは正反対の錨を持つ人と一緒に働くとしたら、その人が大切にしているものを理解するために、どんなことを聞いてみたいですか？';
const disclaimer = 'キャリアアンカー理論とRIESM™の4モードは別の体系です。この彩りは回答をもとにした振り返りの手がかりで、性格やフロントモードを判定するものではありません。';
const safeUrl = value => {
  try { return ['https:', 'http:', 'file:'].includes(new URL(value, location.href).protocol) ? esc(value) : ''; }
  catch { return ''; }
};
function consultation() {
  const c = CONTACT_CONFIG;
  return `<section class="card consultation"><h2>${esc(c.consultationName)}</h2><p>${esc(c.consultationDescription)}</p>
    <a href="${safeUrl(c.consultationUrl)}">${esc(c.ctaLabel || '相談先へ向かう')}<span class="print-url">　${esc(c.consultationUrl)}</span></a>
    ${c.profileText ? `<p>${esc(c.profileText)}</p>` : ''}
    ${c.profileUrl ? `<a href="${safeUrl(c.profileUrl)}">${esc(c.profileLinkLabel)}<span class="print-url">　${esc(c.profileUrl)}</span></a>` : ''}</section>`;
}
function result() {
  const r = resultData();
  const palette = COLORS.modes.map((mode, i) => ({ ...mode, share: r.sought[i] }));
  const stories = [...state.plus.map(k => DATA.ANCHOR_STORY_REACTIONS[k]), DATA.ANCHOR_MINUS_REACTIONS[state.minus]];
  return `<article class="panel report"><section class="report-summary">
    <p class="eyebrow">YOUR CAREER ANCHOR</p><h1>私の心の錨</h1>
    <div class="parchment declaration">${esc(r.declaration)}</div>
    ${state.declaration ? '<p class="edited-label">自分の言葉に整えました</p>' : ''}
    ${editing ? `<form id="declaration-editor"><label for="declaration">自分の言葉で書く</label><textarea id="declaration" maxlength="1000" required>${esc(r.declaration)}</textarea><div class="editor-actions"><button class="primary">保存する</button>${button('reset-edit', '元の文章に戻す', 'ghost')}${button('cancel-edit', 'キャンセル', 'ghost')}</div></form>` :
      button('edit', '自分の言葉に整える', 'ghost')}
    <div class="export-actions">${button('png', '画像で保存', 'primary')}${button('copy', '結果をコピー', 'ghost')}${button('print', 'PDF保存 / 印刷', 'ghost')}</div>
    <h2>${colorHeading}</h2>
    <div class="palette">${palette.map(mode => `<div><div class="mode-label"><b style="--mode-color:${mode.color}">${mode.name}</b><span>${mode.desc}</span></div>
      <div class="track" role="meter" aria-label="${mode.name}" aria-valuemin="${COLOR_GRAPH_MIN}" aria-valuemax="${COLOR_GRAPH_MAX}" aria-valuenow="${Math.min(COLOR_GRAPH_MAX, mode.share).toFixed(2)}" aria-valuetext="${mode.share.toFixed(2)}%"><i style="width:${graphWidth(mode.share)}%;background:${mode.color}"></i></div></div>`).join('')}</div>
    ${dialogue('refrem', COLORS.comment(r))}<p class="notice">${disclaimer}</p>
    <section class="reflection"><h2>最後の問い</h2><p>${reflection}</p></section></section>
    <section class="report-detail">
    ${dialogue('haruka', '今回大切にしたことと、物語で選んだ言葉を見返してみてくださいね。')}
    ${r.top3.map((k, i) => `<section class="card rank rank-${i}"><h2>${['金', '銀', '銅'][i]} · ${esc(DATA.ANCHORS[k].name)}</h2><p class="anchor-catch">「${esc(DATA.ANCHORS[k].short)}」</p><p>${esc(DATA.ANCHOR_DESCRIPTIONS[k].strength)}</p></section>`).join('')}
    <section class="card avoid"><h2>手放してもよい／ストレスを感じやすい場面</h2><p class="anchor-catch">${esc(DATA.ANCHORS[r.bottom1].name)}</p><h3>「${esc(DATA.ANCHORS[r.bottom1].expectation)}」という周囲からの期待に対する反応</h3><p>${esc(DATA.ANCHOR_DESCRIPTIONS[r.bottom1].weakness)}</p></section>
    <section class="card"><h2>物語で選んだ言葉</h2>${stories.map((item, i) => `<blockquote><strong>${['価値観が合う 1', '価値観が合う 2', '価値観が合わない'][i]}</strong><p>${esc(item.quote)}</p></blockquote>`).join('')}
    <p class="notice">${esc(DATA.STORY_CHOICES_APP_NOTE)}</p></section>
    ${consultation()}${siteFooter()}
    <div class="export-actions">${button('review', '回答を見直す', 'ghost')}${button('start', '最初からやり直す', 'ghost')}</div></section></article>
    ${dock('結果')}`;
}
function render() {
  document.body.dataset.theme = state.uiTheme;
  document.body.classList.toggle('has-dock', page > 0);
  app.innerHTML = page === 0 ? top() : page <= 16 ? question() : page <= 18 ? story() : result();
}
function choose(value) {
  if (page <= 16) {
    const choice = Number(value);
    if (state.answers[page - 1] === choice) return;
    state.answers[page - 1] = choice;
    const eligible = candidates();
    state.plus = state.plus.filter(k => eligible.plus.includes(k));
    if (!eligible.minus.includes(state.minus)) state.minus = '';
  } else if (page === 17) {
    if (state.plus.includes(value)) state.plus = state.plus.filter(k => k !== value);
    else if (state.plus.length < 2) state.plus.push(value);
    else return notify('選べるのは2つまでです。');
  } else if (page === 18) {
    if (state.minus === value) return;
    state.minus = value;
  }
  state.declaration = '';
  if (reviewing) state.resume = firstIncomplete();
  save();
  render();
  app.querySelector(`[data-choice="${value}"]`)?.focus({ preventScroll: true });
}
function timestamp() {
  const now = new Date();
  return [now.getFullYear() % 100, now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes()]
    .map(value => String(value).padStart(2, '0')).join('');
}
function print() {
  document.title = `RIESM_心の錨_${timestamp()}`;
  window.addEventListener('afterprint', () => { document.title = title; }, { once: true });
  window.print();
}
async function copy() {
  const c = CONTACT_CONFIG;
  const body = app.querySelector('.report').innerText;
  const text = [body.replace(/自分の言葉に整える|画像で保存|結果をコピー|PDF保存 \/ 印刷|回答を見直す|最初からやり直す/g, ''), c.consultationUrl, c.profileUrl].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(text); notify('結果をコピーしました。'); }
  catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('aria-label', 'コピー用の結果');
    app.querySelector('.report').append(area);
    area.select();
    if (document.execCommand('copy')) { area.remove(); notify('結果をコピーしました。'); }
    else notify('表示された結果を手動でコピーしてください。');
  }
}
async function saveImage() {
  try {
    const r = resultData();
    await document.fonts?.ready;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const width = 1200;
    const inset = 74;
    const available = width - inset * 2;
    function wrap(text, font, maxWidth) {
      ctx.font = font;
      return text.split('\n').flatMap(paragraph => {
        const lines = [];
        let line = '';
        for (const char of paragraph) {
          if (line && ctx.measureText(line + char).width > maxWidth) { lines.push(line); line = ''; }
          line += char;
        }
        return [...lines, line];
      });
    }
    const proseFont = '600 30px "Noto Sans JP", sans-serif';
    const smallFont = '500 22px "Noto Sans JP", sans-serif';
    const anchorsFont = '700 28px "Noto Sans JP", sans-serif';
    const declaration = wrap(r.declaration, proseFont, available - 48);
    const caution = wrap(disclaimer, smallFont, available - 48);
    const anchorLines = [
      ...r.top3.map((key, index) => `${index + 1}位　${DATA.ANCHORS[key].name}`),
      `手放してもよい場面　${DATA.ANCHORS[r.bottom1].name}`
    ].flatMap(label => wrap(label, anchorsFont, available - 48));
    const declarationHeight = declaration.length * 48 + 48;
    const anchorsHeight = anchorLines.length * 42 + 48;
    const cautionHeight = caution.length * 34 + 40;
    canvas.width = width;
    canvas.height = 800 + declarationHeight + anchorsHeight + cautionHeight;

    const gradient = ctx.createLinearGradient(0, 0, width, canvas.height);
    gradient.addColorStop(0, '#18110b');
    gradient.addColorStop(.55, '#24180e');
    gradient.addColorStop(1, '#100d11');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, canvas.height);
    ctx.strokeStyle = '#d5ad61';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, width - 56, canvas.height - 56);
    ctx.textBaseline = 'top';

    function drawText(text, x, y, font, color) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    function card(y, height, background, border) {
      ctx.beginPath();
      ctx.roundRect(inset, y, available, height, 12);
      ctx.fillStyle = background;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawText('RIESM™ CAREER ANCHOR', inset, 68, '700 23px "Noto Sans JP", sans-serif', '#f2cb80');
    drawText('私の心の錨', inset, 110, '700 60px DotGothic16, sans-serif', '#fff2d0');
    let y = 205;
    card(y, declarationHeight, '#e9cd96', '#bd9757');
    declaration.forEach((line, index) => drawText(line, inset + 24, y + 24 + 48 * index, proseFont, '#302016'));
    y += declarationHeight + 30;
    card(y, anchorsHeight, '#292016', '#a4824b');
    anchorLines.forEach((line, index) => drawText(line, inset + 24, y + 24 + 42 * index, anchorsFont, '#fff2d0'));
    y += anchorsHeight + 38;

    drawText(colorHeading, inset, y, '700 28px "Noto Sans JP", sans-serif', '#f2cb80');
    y += 55;
    for (const [index, mode] of COLORS.modes.entries()) {
      drawText(mode.name, inset, y, anchorsFont, mode.color);
      drawText(mode.desc, inset + 190, y + 5, smallFont, '#e8dac5');
      ctx.fillStyle = '#403125';
      ctx.fillRect(inset, y + 40, available, 15);
      ctx.fillStyle = mode.color;
      ctx.fillRect(inset, y + 40, available * graphWidth(r.sought[index]) / 100, 15);
      y += 77;
    }
    y += 10;
    card(y, cautionHeight, '#1a130e', '#a4824b');
    caution.forEach((line, index) => drawText(line, inset + 24, y + 20 + 34 * index, smallFont, '#e8dac5'));
    y += cautionHeight + 24;
    drawText(title, inset, y, smallFont, '#f2cb80');
    drawText('© ninin consulting & counseling LLC.　' + NININ_HOME_URL, inset, y + 40, smallFont, '#e8dac5');
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    if (!blob) throw new Error('PNG encoding failed');
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href; link.download = `RIESM_心の錨_${timestamp()}.png`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 3000);
  } catch { notify('画像を作成できませんでした。'); }
}
app.addEventListener('submit', event => {
  if (event.target.id !== 'declaration-editor') return;
  event.preventDefault();
  state.declaration = event.target.querySelector('textarea').value.trim();
  editing = false; save(); render();
});
app.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.hasAttribute('data-choice')) return choose(target.dataset.choice);
  switch (target.dataset.action) {
    case 'start':
      if (state.resume > 0 && !window.confirm('保存済みの回答を消して最初から始めますか？')) return;
      state = fresh(); reviewing = false; go(1); break;
    case 'resume': go(state.resume || 1); break;
    case 'top': reviewing = false; go(0); break;
    case 'back': go(page - 1); break;
    case 'next': go(page + 1); break;
    case 'review': reviewing = true; go(1); break;
    case 'result': {
      const targetPage = firstIncomplete();
      reviewing = targetPage < 19;
      go(targetPage);
      if (reviewing) notify('変更により未回答になった項目を選んでください。');
      break;
    }
    case 'edit': editing = true; render(); app.querySelector('textarea').focus({ preventScroll: true }); break;
    case 'cancel-edit': editing = false; render(); break;
    case 'reset-edit': state.declaration = ''; editing = false; save(); render(); break;
    case 'print': print(); break;
    case 'copy': copy(); break;
    case 'png': saveImage(); break;
  }
});
if (/Line/i.test(navigator.userAgent)) {
  const prompt = document.createElement('aside');
  prompt.className = 'browser-note';
  prompt.textContent = 'LINEで開いている場合は、メニューから「ブラウザで開く」を選ぶと、結果を保存しやすくなります。';
  document.body.prepend(prompt);
}
go(0, true);
}
