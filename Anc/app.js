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
const key = 'ninin-career-anchor-v2';
const modeGuideLabel = 'RIESM™の4モード';
const modeGuidePath = '../riesm/index.html#term-modes';
const modeExplanation = '前半の設問で選んだ言葉と、町づくりの3場面で選んだ行動に、' + modeGuideLabel + 'がどのように表れたかを示しています。';
const naturalBalanceLabel = '「ありのまま」のバランス';
const modeReflection = modeGuideLabel + 'は' + naturalBalanceLabel + 'の他、仕事の選択やリーダーシップを発揮する場面などでは変わるのじゃよ。おぬしはどうだったかの？';
const tuneModes = new URLSearchParams(location.search).get('mode') === 'tuning';
let sceneModeWeight = 60;
const resonancePrompt = 'この言葉を選んだのは、これまでのどんな経験を思い出したからですか？';
const reflection = 'この言葉のどの部分に違和感がありましたか？';
const sceneReflection = 'これを今読んで、どう感じるかの？';
const THEME_OPTIONS = [
  { key: 'parchment', label: 'Aに近い', description: '羊皮紙のような背景。' },
  { key: 'clear', label: 'どちらかと\nいえばA', description: '背景の酒場がよく見える透明。' },
  { key: 'soft', label: 'どちらかと\nいえばB', description: '少しだけ透明を落として黒っぽさを出す。' },
  { key: 'black', label: 'Bに近い', description: '黒い魔法書のような背景。' }
];
const THEME_KEYS = THEME_OPTIONS.map(theme => theme.key);
const makeStoryImages = () => Object.fromEntries(
  COLORS.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).map((image, index) => [COLORS.anchors[index], image])
);
const fresh = () => ({
  uiTheme: 'clear', answers: Array(14).fill(null), plus: [], expandedAnchors: false, minus: '',
  modeScenes: {}, tieOrder: COLORS.shuffle(COLORS.anchors), declaration: '', resume: 0, storyImages: makeStoryImages()
});
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.answers?.length === 14 && new Set(saved.tieOrder).size === 8 &&
        COLORS.anchors.every(k => saved.tieOrder.includes(k)) &&
        Array.isArray(saved.plus) && typeof saved.declaration === 'string') {
      if (!THEME_KEYS.includes(saved.uiTheme)) {
        saved.uiTheme = 'clear';
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* Keep the migrated session in memory. */ }
      }
      const images = COLORS.anchors.map(anchor => saved.storyImages?.[anchor]);
      if (new Set(images).size !== 8 || !images.every(n => Number.isInteger(n) && n >= 1 && n <= 8)) {
        saved.storyImages = makeStoryImages();
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* Keep the migrated session in memory. */ }
      }
      if (!saved.modeScenes || typeof saved.modeScenes !== 'object') {
        saved.modeScenes = {};
        if (saved.resume >= 16) saved.resume = 16;
      }
      saved.plus = [...new Set(saved.plus.filter(key => COLORS.anchors.includes(key)))].slice(0, 2);
      return saved;
    }
  } catch { /* A restricted browser can still run the work in memory. */ }
  return fresh();
}
let state = load();
let page = 0;
let reviewing = false;
let editing = false;
let pendingScaleChoice = null;
let pendingThemeChoice = null;
const scaleHint = 'もう一度押して決定';
let themeChoosing = false;
let storyStage = 'intro';
let lastSelectedCard = null;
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
const modeSceneKeys = () => [...state.plus, 'common'];
function modeSceneState(key) {
  return state.modeScenes[key] ??= { order: COLORS.shuffle(COLORS.modes.map(mode => mode.key)), picks: [] };
}
const validChoice = value => Number.isInteger(value) && value >= 0 && value <= 3;
function firstIncomplete() {
  const missing = state.answers.findIndex((value, i) => i < 8 ? !validChoice(value) : !validChoice(value?.keep) || !validChoice(value?.drop) || value.keep === value.drop);
  if (missing >= 0) return missing + 1;
  const options = candidates();
  if (state.plus.length !== 2 || new Set(state.plus).size !== 2 || !state.plus.every(k => COLORS.anchors.includes(k))) return 15;
  const missingScene = modeSceneKeys().findIndex(key => !COLORS.validModePicks(state.modeScenes[key]?.picks));
  if (missingScene >= 0) return 16 + missingScene;
  return options.minus.includes(state.minus) ? 20 : 19;
}
function go(target, replace = false, targetStoryStage = 'intro') {
  lastSelectedCard = null;
  page = Math.max(0, Math.min(Number(target) || 0, firstIncomplete()));
  themeChoosing = false;
  pendingScaleChoice = null;
  pendingThemeChoice = null;
  storyStage = page === 9 || page === 15 ? targetStoryStage : 'intro';
  if (page > 0) {
    state.resume = reviewing ? firstIncomplete() : page;
    save();
  }
  if (page >= 16 && page <= 18) {
    modeSceneState(modeSceneKeys()[page - 16]);
    save();
  }
  editing = false;
  history[replace ? 'replaceState' : 'pushState']({ anchorPage: page, reviewing, storyStage }, '');
  render();
  window.scrollTo(0, 0);
}
function turnPage(target, stage = 'intro') {
  document.querySelector('.page-turn-sheet')?.remove();
  const panel = app.querySelector(':scope > .panel');
  if (!panel || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    go(target, false, stage);
    return;
  }
  const { top, left, width, height } = panel.getBoundingClientRect();
  const panelStyle = getComputedStyle(panel);
  const sheet = panel.cloneNode(true);
  sheet.classList.add('page-turn-sheet');
  sheet.inert = true;
  sheet.setAttribute('aria-hidden', 'true');
  sheet.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  Object.assign(sheet.style, {
    top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px`,
    backgroundImage: panelStyle.backgroundImage,
    backgroundSize: panelStyle.backgroundSize,
    backgroundPosition: panelStyle.backgroundPosition,
    color: panelStyle.color,
    borderColor: panelStyle.borderColor
  });
  go(target, false, stage);
  document.body.append(sheet);
  const perspective = Math.max(1100, width * 3);
  const animation = sheet.animate([
    { transform: `perspective(${perspective}px) rotateY(0deg)`, opacity: 1 },
    { transform: `perspective(${perspective}px) rotateY(-90deg)`, opacity: 0 }
  ], { duration: 500, easing: 'ease-in-out' });
  animation.finished.then(() => sheet.remove(), () => sheet.remove());
}
function showThemeChooser(replace = false) {
  page = 0;
  themeChoosing = true;
  pendingThemeChoice = null;
  pendingScaleChoice = null;
  storyStage = 'intro';
  editing = false;
  history[replace ? 'replaceState' : 'pushState']({ anchorPage: 0, reviewing: false, themeChoosing: true }, '');
  render();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', event => {
  reviewing = Boolean(event.state?.reviewing);
  if (event.state?.themeChoosing) return showThemeChooser(true);
  go(event.state?.anchorPage ?? 0, true, event.state?.storyStage || 'intro');
});
function dialogue(who, message, { rubyAnchor = false, examples = [] } = {}) {
  const character = DATA.CONFIG[who === 'haruka' ? 'char2' : 'char1'];
  const text = esc(message);
  const content = rubyAnchor ? text.replaceAll('錨', '<ruby>錨<rt>いかり</rt></ruby>') : text;
  const body = examples.length
    ? content.split('\n\n').map((paragraph, i) => `<p>${paragraph}</p>${examples[i] || ''}`).join('')
    : `<p>${content}</p>`;
  return `<div class="dialogue ${who}"><img src="${esc(character.img)}" alt="" width="76" height="76"><div><strong>${esc(character.name)}</strong>${body}</div></div>`;
}
const button = (action, label, kind = '', disabled = false) =>
  `<button type="button" class="${kind}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
function dock(step, count) {
  const gauge = count === undefined ? '' : `<div class="gauge" role="status">
    <span class="diamonds" aria-hidden="true">${[0, 1].map(i => `<i class="selection-diamond${i < count ? ' is-selected' : ''}"></i>`).join('')}</span>
    <span class="sr-only">${count} / 2 選択済み</span></div>`;
  const progressLabel = page <= 19 ? `第${page}問 / 全19問` : '完了';
  return `<div class="dock">${gauge}<div class="dock-row">${button('top', 'TOPへ戻る', 'ghost')}<span>${step}</span><strong>${progressLabel}</strong></div>
    <progress aria-label="ワーク全体の進捗" aria-valuetext="${progressLabel}" max="19" value="${Math.min(page, 19)}"></progress></div>`;
}
function navigation(valid) {
  return `<div class="nav">${button('back', '戻る', 'ghost')}${button('next', page === 19 ? '結果を見る' : '次へ', 'primary', !valid)}</div>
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
    ${dialogue('refrem', 'よく来たな。\nここでは、おぬしが大切にしている「Role＝役割」における「絶対に譲れない軸」を見極めるための問いを用意したぞい。直感で答えてゆくのじゃ。')}
    ${dialogue('haruka', '全部で19問です。はじめに働くうえで大切にしたいことを選び、後半は町づくりの物語で、どんな関わり方が自然かを考えます。\n4段階の印や選択肢から、自分が「そう感じる」ところを選んでくださいね！')}
    <div class="choices definitions">
      <section class="card"><h2>『キャリアアンカー（心の錨）』とは？</h2><p>働き方を選ぶときに、これだけは手放したくないと思う価値観や、やりがいのよりどころじゃ。</p></section>
      <section class="card"><h2>このワークで観えること</h2><p>問いと物語を通して、今大切にしたい錨と、距離を置きたい働き方を見つめるのじゃ。</p></section>
    </div>
    <div class="top-start-menu">
      ${button('start', 'はじめる', 'primary')}
      ${button('resume', '続きから始める', 'top-resume', state.resume <= 0)}
      ${button('skip-guide', '二度目なので説明なしで始める', 'ghost top-skip')}
      <a class="top-guide-action" href="./guide.html#workshop">このアプリをワークで使う場合の注意と使い方</a>
      <a class="top-guide-action" href="./guide.html#theory">このワークの理論的背景</a>
    </div>
    <nav class="top-info-links" aria-label="ワークの案内">
      <a class="top-info-link" href="./guide.html#one-on-one">1on1活用ガイド</a>
      ${button('about', '<span aria-hidden="true">📖</span> 心の錨の魔法とは？', 'top-info-link')}
      ${button('talk', '<span aria-hidden="true">💬</span> ひとに話してみる', 'top-info-link')}
    </nav>
    <dialog id="about-dialog" class="top-info-dialog" aria-labelledby="about-title">
      <h2 id="about-title">心の錨の魔法とは？</h2>
      ${dialogue('refrem', '『心の錨（キャリアアンカー）』とは、シャインという心理学の賢者がとなえた、働くうえで【どうしても譲れない価値観】のことじゃ。\n\n自分の錨を知っておけば、人生の航海で迷ったときにも、自分を見失わずに納得のいく選択ができるようになるぞよ。\n\nお主の心の奥底に眠る錨を探す……それがこの魔法じゃ！', { rubyAnchor: true })}
      <form method="dialog"><button class="ghost">閉じる</button></form>
    </dialog>
    <dialog id="talk-dialog" class="top-info-dialog" aria-labelledby="talk-title">
      <h2 id="talk-title">酒場の片隅で</h2>
      ${dialogue('refrem', '働き方を考えて浮かんだ思いは、ひとに話してみると深まることもあるぞ。ゆっくり話せる場所を紹介しよう。')}
      ${consultation()}
      <form method="dialog"><button class="ghost">閉じる</button></form>
    </dialog>
    ${siteFooter()}</section>`;
}
function themePicker() {
  const selected = pendingThemeChoice ?? state.uiTheme;
  const showHint = pendingThemeChoice !== null;
  return `<section class="panel theme-picker"><p class="eyebrow">最初の準備</p><h1>魔法陣の色を選ぶ</h1>
    <p>この先の画面枠に使う雰囲気を選んでください。</p>
    <div class="question-choice question-choice-a"><b class="question-label">A</b><p>羊皮紙っぽいほうが好み</p></div>
    <div class="question-answer" aria-describedby="theme-confirmation">
      <div class="choices scale" role="group" aria-label="画面枠の雰囲気">${THEME_OPTIONS.map((theme, i) =>
        `<button type="button" class="scale-button" data-theme-choice="${theme.key}" aria-pressed="${selected === theme.key}"><span class="scale-symbols" aria-hidden="true"><i class="scale-a"></i><i class="scale-b"></i></span><span>${esc(theme.label).replace('\n', '<br>')}</span>${showHint && selected === theme.key ? `<small>${scaleHint}</small>` : ''}</button>`
      ).join('')}</div>
    </div>
    <div class="question-choice question-choice-b"><b class="question-label">B</b><p>黒い魔法書っぽいほうが好み</p></div>
<div id="theme-confirmation" class="theme-help"><b>印を押すとその場で雰囲気を確認できます。同じ印をもう一度押すと決定します。</b>
      ${THEME_OPTIONS.map(theme => `<p>${esc(theme.label.replace('\n', ''))}：${esc(theme.description)}</p>`).join('')}
    </div>
    <div class="scale-nav">${button('theme-back', '戻る', 'ghost')}</div>
  </section>`;
}
function cardSelectionExample(showDiscard) {
  return `<div class="card-selection-example" role="img" aria-label="${showDiscard ? '見本：手に取るカードは下に、捨てるカードは上に移動します' : '見本：手に取るカードが下に移動します'}">
    ${['', '手に取る', showDiscard ? '捨てる' : '', ''].map(mark =>
      `<span class="example-card" data-mark="${mark}" aria-hidden="true">${mark ? `<span>${mark}</span>` : ''}</span>`
    ).join('')}
  </div>`;
}
function cardIntro() {
  return `<section class="panel"><h1>ここからはカード選び！</h1>
    ${dialogue('haruka', 'ここからは、4枚のカードから2枚を選びます。\n\n① まず、今の自分がいちばん大切にしたいカードを1枚押してください。「手に取る」の印がつきます。\n\n② 次に、残りの3枚から、今の自分なら捨ててもいいカードを1枚押してください。「捨てる」の印がつきます。\n\n選び直したいときは、印がついたカードをもう一度押すと、その選択だけ取り消せます。2枚が決まったら「次へ」を押してくださいね。', {
      examples: ['', cardSelectionExample(false), cardSelectionExample(true)]
    })}
    <div class="nav">${button('back', '戻る', 'ghost')}${button('card-select', 'カード選びへ進む', 'primary')}</div>
  </section>${dock('STEP 02　カード選択の説明')}`;
}
function question() {
  if (page === 9 && storyStage === 'intro') return cardIntro();
  const current = state.answers[page - 1];
  if (page <= 8) {
    const q = DATA.QUESTIONS[page - 1];
    const labels = ['Aに近い', 'どちらかと\nいえばA', 'どちらかと\nいえばB', 'Bに近い'];
    const selected = pendingScaleChoice ?? current;
    return `<section class="panel ab-panel" aria-label="A/B比較">${page === 1 ? '<h1>どちらが今の自分に近いですか？</h1>' : ''}
      <div class="question-choice question-choice-a"><b class="question-label">A</b><p>${esc(q.textA)}</p></div>
<div class="question-answer">
      <div class="choices scale" role="group" aria-label="AとBの比較">${labels.map((label, i) =>
        `<button type="button" class="scale-button" data-scale-choice="${3 - i}" aria-pressed="${selected === 3 - i}"><span class="scale-symbols" aria-hidden="true"><i class="scale-a"></i><i class="scale-b"></i></span><span>${esc(label).replace('\n', '<br>')}</span></button>`
      ).join('')}</div>
      </div>
      <div class="question-choice question-choice-b"><b class="question-label">B</b><p>${esc(q.textB)}</p></div>
      <div class="scale-nav">${button('back', '戻る', 'ghost')}${reviewing ? button('result', '結果画面へ戻る', 'ghost') : ''}</div>
      </section>${dock('STEP 01　A/B比較')}`;
  }
  const q = DATA.CARDS[page - 9];
  const { keep, drop } = current || {};
  const count = Number(validChoice(keep)) + Number(validChoice(drop));
  const guide = count === 2 ? 'これでよければ「次へ」を押してくださいね。'
    : validChoice(keep) ? '②『１枚捨てなくてはならない』ので選んでください。'
    : '① 1枚選んでくださいね';
  return `<section class="panel" aria-label="${esc(q.title)}"><div class="card-question">${dialogue('refrem', q.title)}</div>
    <div class="choices card-choices" role="group" aria-label="${esc(guide)}">${q.options.map(([, label], i) => {
      const mark = keep === i ? '手に取る' : drop === i ? '捨てる' : '';
      return `<button type="button" class="choice${mark && i === lastSelectedCard ? ' is-front' : ''}" data-choice="${i}" data-card-role="${mark}" aria-pressed="${Boolean(mark)}">${mark ? `<span class="card-badge">${mark}</span>` : ''}<strong>${esc(label)}</strong></button>`;
    }).join('')}</div>
    <div class="card-guide" role="status">${dialogue('haruka', guide)}</div>
    ${navigation(count === 2)}</section>${dock('STEP 02　カード選択', count)}`;
}
function storyIntro() {
  return `<section class="panel story-intro"><p class="eyebrow">辺境の町づくり · シーン 1</p>
    <h1>仲間たちの言葉を聞く前に</h1>
    ${dialogue('refrem', 'よくぞ答えた。\nここからは町づくりの物語じゃ。')}
    <div class="story-scene" aria-label="辺境の町づくりの場面説明">
      <p class="story-scene-lead">${esc(DATA.STORY_INTRO_LINE)}</p>
      ${DATA.STORY_LINES.map(line => `<p>${esc(line)}</p>`).join('')}
    </div>
    ${dialogue('haruka', 'この依頼を聞いた仲間たちは、それぞれ違うことを言いました。\n「わかる」「自分もそう感じる」と思う言葉を2つ選んでください。')}
    <div class="story-actions">${button('story-select', '仲間たちの言葉を聞く', 'primary')}</div>
    <div class="scale-nav">${button('back', '戻る', 'ghost')}${reviewing ? button('result', '結果画面へ戻る', 'ghost') : ''}</div>
  </section>${dock('STEP 03　場面説明')}`;
}
function story() {
  const positive = page === 15;
  if (positive && storyStage === 'intro') return storyIntro();
  const { plus: recommended, minus } = candidates();
  const expanded = state.expandedAnchors || state.plus.some(key => !recommended.includes(key));
  const options = positive
    ? [...recommended, ...(expanded ? COLORS.anchors.filter(key => !recommended.includes(key)) : [])]
    : minus;
  const quotes = positive ? DATA.ANCHOR_STORY_REACTIONS : DATA.ANCHOR_MINUS_REACTIONS;
  return `<section class="panel"><p class="eyebrow">辺境の町づくり · シーン ${positive ? 1 : 2}</p>
    <h1>${positive ? '「わかる」と思う言葉を2つ' : '「絶対こうは思わない」言葉を1つ'}</h1>
    ${positive ? dialogue('haruka', '「わかる」「自分もそう感じる」と思った順に、仲間の言葉を2つ選んでください。') :
      dialogue('haruka', '教えてくれてありがとう！\nほかに、こんなことを言ってる人もいたよ。') +
      '<p>「自分は絶対こうは思わない」「この働き方はごめんだ」と一番強く感じる言葉を1つ選んでください。</p>'}
    <div class="choices story-choices">${options.map(k => {
      const selected = positive ? state.plus.includes(k) : state.minus === k;
      const mark = selected ? (positive ? ['①', '②'][state.plus.indexOf(k)] : '✕') : '';
      return `<button type="button" class="choice story-option${positive ? '' : ' story-minus'}" data-choice="${k}" aria-pressed="${selected}">
        <span class="story-portrait"><img src="./img/${state.storyImages[k]}.jpg" alt="">${mark ? `<b aria-hidden="true">${mark}</b>` : ''}</span>
        <span class="story-quote">${esc(quotes[k].quote)}${positive && mark ? `<span class="sr-only">選択順 ${mark}</span>` : ''}</span>
      </button>`;
    }).join('')}</div>
    ${positive && !expanded ? button('more-anchors', 'ほかの錨の言葉も見る', 'ghost') : ''}
    ${navigation(positive ? state.plus.length === 2 : Boolean(state.minus))}</section>
    ${dock('STEP 03　町づくりの物語', positive ? state.plus.length : undefined)}`;
}
function modeQuestion() {
  const key = modeSceneKeys()[page - 16];
  const scene = DATA.MODE_SCENES[key];
  const { order, picks } = modeSceneState(key);
  const guide = picks.length === 2 ? 'これでよければ「次へ」を押してくださいね。'
    : picks.length === 1 ? '② 次に自然にしそうなカードを1枚選んでください。'
    : '① いちばん自然にしそうなカードを1枚選んでください。';
  return `<section class="panel" aria-label="関わり方を選ぶ">
    <div class="card-question">${dialogue('refrem', scene.prompt)}</div>
    <div class="choices card-choices" role="group" aria-label="自然にしそうな動きを順に2枚選ぶ">${order.map((mode, index) => {
      const rank = picks.indexOf(mode);
      const mark = rank < 0 ? '' : `${rank + 1}番目`;
      return `<button type="button" class="choice" data-choice="${index}" data-card-role="${mark}" aria-pressed="${rank >= 0}">
        ${mark ? `<span class="card-badge">${mark}</span>` : ''}<strong>${esc(scene.options[mode])}</strong></button>`;
    }).join('')}</div>
    <div class="card-guide" role="status">${dialogue('haruka', guide)}</div>
    ${navigation(picks.length === 2)}</section>${dock('STEP 03　関わり方', picks.length)}`;
}
function resultData() {
  const scores = COLORS.anchorResult(state.answers, state.tieOrder);
  const values = {
    TF: '専門性を高めて活かすこと', GM: '人や組織の力をつなぎ、成果を生み出すこと',
    AU: '自分の判断や裁量を活かすこと', SE: '安心できる基盤のもとで働くこと',
    EC: '自分の発想で新しい価値を生み出すこと', SV: '仕事を通じて人や社会に貢献すること',
    CH: '難しい課題に取り組み、乗り越えること', LS: '大切にしたい生き方と仕事を両立すること'
  };
  const generated = `私は、働くうえで、${state.plus.map(key => values[key]).join('と、')}を大切にしたい。`;
  const scenes = modeSceneKeys().map(key => ({
    ...DATA.MODE_SCENES[key], picks: state.modeScenes[key].picks
  }));
  const modes = COLORS.scoreResponseModes(state.answers, scenes.map(scene => scene.picks), sceneModeWeight)
    .sort((a, b) => b.share - a.share);
  return { ...scores, scenes, modes, declaration: state.declaration || generated };
}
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
function anchorGuide() {
  const explanations = {
    TF: '関心のある分野の知識や技を深めて、仕事に活かすことを大切にする錨じゃ。',
    GM: '人それぞれの力をつなぎ、チームとして成果を出すことを大切にする錨じゃ。',
    AU: '仕事の進め方を自分で考え、判断や工夫を反映できることを大切にする錨じゃ。',
    SE: '収入や仕事、暮らしに見通しがあり、安心できる土台で働くことを大切にする錨じゃ。',
    EC: '自分の発想を形にして、新しい仕組みや価値を生み出すことを大切にする錨じゃ。',
    SV: '大切にしている考えを仕事に活かし、人や社会の役に立つことを重んじる錨じゃ。',
    CH: '難しい課題に向き合い、工夫を重ねて乗り越えることを大切にする錨じゃ。',
    LS: '仕事と、自分が大切にしたい暮らしを、納得できる形で両立することを大切にする錨じゃ。'
  };
  const list = `<dl>${COLORS.anchors.map(key =>
    `<dt><b>${esc(DATA.ANCHORS[key].name)}</b></dt><dd>${esc(explanations[key])}</dd>`
  ).join('')}</dl>`;
  return `<dialog id="anchor-guide" class="top-info-dialog" aria-labelledby="anchor-guide-title">
    <h2 id="anchor-guide-title">キャリアアンカーと8つの錨</h2>
    ${dialogue('refrem', 'キャリアアンカーは、組織心理学者のエドガー・H・シャインが提唱した考え方じゃ。仕事の経験を重ねるうちに、「自分は何が得意か」「仕事に何を求めるか」「何を大切にしたいか」が見えてくる。それらが結びついて、働き方を選ぶときに手放したくない軸になる。その軸を、船をつなぎとめる錨にたとえたのじゃ。\n\nたとえば、次の仕事を選ぶとき、条件がどれほど魅力的でも「これだけは譲りたくない」と思うものは何かの？ そこに、お主の錨を知る手がかりがあるぞ。代表的な八つの錨を紹介しよう。', { rubyAnchor: true, examples: ['', list] })}
    <form method="dialog"><button class="ghost">閉じる</button></form>
  </dialog>`;
}
function renderModeBars(modes) {
  return modes.map(mode => `<div>
    <div class="mode-label"><b style="--mode-color:${mode.color}">${mode.name}(${mode.key})</b><span>${mode.desc}</span></div>
    <div class="track" aria-hidden="true"><i style="width:${mode.share}%;background:${mode.color}"></i></div>
  </div>`).join('');
}
function result() {
  const r = resultData();
  const rejected = DATA.ANCHOR_MINUS_REACTIONS[state.minus];
  return `<article class="panel report"><section class="report-summary">
    <p class="eyebrow">YOUR CAREER ANCHOR</p>
    ${dialogue('refrem', 'ふむ……見えたぞ。ここに並ぶ三つは、お主の回答から浮かんだ錨の候補じゃ。', { rubyAnchor: true })}
    <section class="anchor-candidates"><h2>心の錨（キャリアアンカー）</h2>
      ${button('anchor-guide', 'キャリアアンカーとは？ 8つの錨を見る', 'top-info-link')}
      <div class="anchor-candidate-cards" role="group" aria-label="アンカー候補のカード" tabindex="0">
      ${r.top3.map((key, i) => `<button type="button" class="card anchor-result-card" data-action="zoom-anchor" aria-pressed="false"><span class="anchor-result-title">${['Ⅰ', 'Ⅱ', 'Ⅲ'][i]}　${esc(DATA.ANCHORS[key].name)}</span><span class="anchor-catch">「${esc(DATA.ANCHORS[key].short)}」</span><span>${esc(DATA.ANCHOR_DESCRIPTIONS[key].strength)}</span></button>`).join('')}
      </div>
    </section>
    <section class="report-modes" aria-label="RIESM™の4モード">
      <p>${modeExplanation.replace(modeGuideLabel, `<a href="${modeGuidePath}" target="_blank" rel="noopener">${modeGuideLabel}</a>`)}</p>
      <div class="palette" id="result-mode-bars">${renderModeBars(r.modes)}</div>
    </section>
    ${tuneModes ? `<div class="mode-tuning export-actions">
      <label for="scene-mode-weight">開発用：Q16〜18の配点枠</label>
      <input id="scene-mode-weight" type="range" min="0" max="100" step="1" value="${sceneModeWeight}">
      <output id="mode-weight-label" for="scene-mode-weight">Q16〜18 ${sceneModeWeight}% ／ Q1〜14 ${100 - sceneModeWeight}%</output>
      <p>配点枠の比率です。手がかりがない回答は加点しないため、実際の寄与は異なります。初期値は60%です。</p>
    </div>` : ''}
    ${dialogue('refrem', modeReflection).replace(naturalBalanceLabel, `<a href="../rm/index.html" target="_blank" rel="noopener">${naturalBalanceLabel}</a>`)}
    <h1>私の心の錨</h1>
    ${dialogue('haruka', 'あなたが共感した二つの言葉から、「私の心の錨」をまとめてみました。しっくりくる言い方があったら、「自分の言葉に整える」で書き換えてみてくださいね。', { rubyAnchor: true })}
    <div class="parchment declaration">${esc(r.declaration)}</div>
    ${state.declaration ? '<p class="edited-label">自分の言葉に整えました</p>' : ''}
    ${editing ? `<form id="declaration-editor"><label for="declaration">自分の言葉で書く</label><textarea id="declaration" maxlength="1000" required>${esc(r.declaration)}</textarea><div class="editor-actions"><button class="primary">保存する</button>${button('reset-edit', '元の文章に戻す', 'ghost')}${button('cancel-edit', 'キャンセル', 'ghost')}</div></form>` :
      button('edit', '自分の言葉に整える', 'ghost')}
    <div class="export-actions">${button('png', '画像で保存', 'primary')}${button('copy', '結果をコピー', 'ghost')}${button('print', 'PDF保存 / 印刷', 'ghost')}</div>
    <section class="card"><h2>私が共感した2つの言葉</h2>
      ${state.plus.map(key => `<blockquote><strong>${esc(DATA.ANCHORS[key].name)}</strong><p>${esc(DATA.ANCHOR_STORY_REACTIONS[key].quote)}</p></blockquote>`).join('')}
      <p>${resonancePrompt}</p>
    </section>
    </section>
    <section class="report-detail">
    ${dialogue('refrem', sceneReflection)}
    <section class="card"><h2>おぬしが選んだ関わり方</h2>
      ${r.scenes.map(scene => `<h3>◆ ${esc(scene.title)}</h3><ol>${scene.picks.map(key => `<li>${esc(scene.options[key])}</li>`).join('')}</ol>`).join('')}
    </section>
    ${dialogue('haruka', reflection)}
    <section class="card"><h2>違和感があった言葉</h2><blockquote>${esc(rejected.quote)}</blockquote></section>
    ${consultation()}${siteFooter()}
    <div class="export-actions">${button('review', '回答を見直す', 'ghost')}${button('start', '最初からやり直す', 'ghost')}</div></section></article>
    ${anchorGuide()}${dock('結果')}`;
}
function render() {
  document.body.dataset.theme = pendingThemeChoice || state.uiTheme;
  document.body.classList.toggle('has-dock', page > 0 && !themeChoosing);
  app.innerHTML = themeChoosing ? themePicker() : page === 0 ? top() : page <= 14 ? question() : page === 15 || page === 19 ? story() : page <= 18 ? modeQuestion() : result();
}
function choose(value) {
  if (page <= 14) {
    const choice = Number(value);
    if (page <= 8) {
      if (state.answers[page - 1] === choice) return;
      state.answers[page - 1] = choice;
    } else {
      const answer = { keep: null, drop: null, ...state.answers[page - 1] };
      if (answer.keep === choice) answer.keep = null;
      else if (answer.drop === choice) answer.drop = null;
      else if (answer.keep === null) answer.keep = choice;
      else if (answer.drop === null) answer.drop = choice;
      else return;
      state.answers[page - 1] = answer;
      lastSelectedCard = answer.keep === choice || answer.drop === choice ? choice : null;
    }
    const eligible = candidates();
    if (!eligible.minus.includes(state.minus)) state.minus = '';
  } else if (page === 15) {
    if (!COLORS.anchors.includes(value)) return;
    if (state.plus.includes(value)) state.plus = state.plus.filter(k => k !== value);
    else if (state.plus.length < 2) state.plus.push(value);
    else return notify('選べるのは2つまでです。');
  } else if (page <= 18) {
    const { order, picks } = modeSceneState(modeSceneKeys()[page - 16]);
    const mode = order[Number(value)];
    if (!mode) return;
    const index = picks.indexOf(mode);
    if (index >= 0) picks.splice(index, 1);
    else if (picks.length < 2) picks.push(mode);
    else return notify('選び直すときは、選んだカードをもう一度押してください。');
  } else if (page === 19) {
    if (state.minus === value) return;
    state.minus = value;
  }
  if (reviewing) state.resume = firstIncomplete();
  save();
  render();
  app.querySelector(`[data-choice="${value}"]`)?.focus({ preventScroll: true });
}
function chooseScale(value) {
  const choice = Number(value);
  if (pendingScaleChoice !== choice) {
    pendingScaleChoice = choice;
    render();
    app.querySelector(`[data-scale-choice="${value}"]`)?.focus({ preventScroll: true });
    return;
  }
  pendingScaleChoice = null;
  choose(value);
  turnPage(page + 1);
}
function chooseTheme(value) {
  if (!THEME_KEYS.includes(value)) return;
  if (pendingThemeChoice !== value) {
    pendingThemeChoice = value;
    render();
    app.querySelector(`[data-theme-choice="${value}"]`)?.focus({ preventScroll: true });
    return;
  }
  state.uiTheme = value;
  pendingThemeChoice = null;
  save();
  turnPage(1);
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
  const modeShares = resultData().modes.map(mode => `${mode.name}(${mode.key}) ${mode.share.toFixed(1)}%`).join(' / ');
  const text = [body.replace(/自分の言葉に整える|画像で保存|結果をコピー|PDF保存 \/ 印刷|回答を見直す|最初からやり直す/g, ''), modeShares, c.consultationUrl, c.profileUrl].filter(Boolean).join('\n');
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
    const wrapSection = lines => lines.flatMap(line => wrap(line, smallFont, available - 48));
    const candidateLines = wrapSection([
      '心の錨（キャリアアンカー）',
      ...r.top3.flatMap((key, i) => [`${['Ⅰ', 'Ⅱ', 'Ⅲ'][i]}　${DATA.ANCHORS[key].name}`, DATA.ANCHOR_DESCRIPTIONS[key].strength])
    ]);
    const candidateHeight = candidateLines.length * 34 + 40;
    const resonance = wrapSection([
      '私が共感した2つの言葉',
      ...state.plus.flatMap(key => [DATA.ANCHORS[key].name, DATA.ANCHOR_STORY_REACTIONS[key].quote]),
      resonancePrompt
    ]);
    const caution = wrapSection([
      `リフレム　${sceneReflection}`,
      'おぬしが選んだ関わり方',
      ...r.scenes.flatMap(scene => [`◆ ${scene.title}`, ...scene.picks.map((key, j) => `${j + 1}番目　${scene.options[key]}`)]),
      '',
      `ハルカ　${reflection}`,
      '違和感があった言葉', DATA.ANCHOR_MINUS_REACTIONS[state.minus].quote
    ]);
    const declarationHeight = declaration.length * 48 + 48;
    const resonanceHeight = resonance.length * 34 + 40;
    const cautionHeight = caution.length * 34 + 40;
    const modeNotes = wrap(modeExplanation, smallFont, available);
    canvas.width = width;
    canvas.height = 860 + candidateHeight + declarationHeight + resonanceHeight + cautionHeight + modeNotes.length * 34;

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
    let y = 110;
    card(y, candidateHeight, '#292016', '#a4824b');
    candidateLines.forEach((line, i) => drawText(line, inset + 24, y + 20 + i * 34, smallFont, '#fff2d0'));
    y += candidateHeight + 38;
    modeNotes.forEach(line => { drawText(line, inset, y, smallFont, '#e8dac5'); y += 34; });
    y += 12;
    for (const mode of r.modes) {
      drawText(`${mode.name}(${mode.key})`, inset, y, anchorsFont, mode.color);
      drawText(mode.desc, inset + 390, y + 5, smallFont, '#e8dac5');
      ctx.fillStyle = '#403125';
      ctx.fillRect(inset, y + 40, available, 15);
      ctx.fillStyle = mode.color;
      ctx.fillRect(inset, y + 40, available * mode.share / 100, 15);
      y += 77;
    }
    y += 16;
    drawText('私の心の錨', inset, y, '700 42px DotGothic16, sans-serif', '#fff2d0');
    y += 56;
    card(y, declarationHeight, '#e9cd96', '#bd9757');
    declaration.forEach((line, index) => drawText(line, inset + 24, y + 24 + 48 * index, proseFont, '#302016'));
    y += declarationHeight + 30;
    card(y, resonanceHeight, '#292016', '#a4824b');
    resonance.forEach((line, i) => drawText(line, inset + 24, y + 20 + i * 34, smallFont, '#fff2d0'));
    y += resonanceHeight + 38;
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
app.addEventListener('input', event => {
  if (!tuneModes || event.target.id !== 'scene-mode-weight') return;
  sceneModeWeight = Number(event.target.value);
  app.querySelector('#mode-weight-label').textContent =
    `Q16〜18 ${sceneModeWeight}% ／ Q1〜14 ${100 - sceneModeWeight}%`;
  app.querySelector('#result-mode-bars').innerHTML = renderModeBars(resultData().modes);
});
app.addEventListener('submit', event => {
  if (event.target.id !== 'declaration-editor') return;
  event.preventDefault();
  state.declaration = event.target.querySelector('textarea').value.trim();
  editing = false; save(); render();
});
app.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.hasAttribute('data-theme-choice')) return chooseTheme(target.dataset.themeChoice);
  if (target.hasAttribute('data-scale-choice')) return chooseScale(target.dataset.scaleChoice);
  if (target.hasAttribute('data-choice')) return choose(target.dataset.choice);
  switch (target.dataset.action) {
    case 'anchor-guide': app.querySelector('#anchor-guide')?.showModal(); break;
    case 'zoom-anchor': {
      const wasExpanded = target.getAttribute('aria-pressed') === 'true';
      app.querySelector('.anchor-result-card[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      if (!wasExpanded) target.setAttribute('aria-pressed', 'true');
      break;
    }
    case 'about': app.querySelector('#about-dialog')?.showModal(); break;
    case 'talk': app.querySelector('#talk-dialog')?.showModal(); break;
    case 'start':
    case 'skip-guide': {
      if (state.resume > 0 && !window.confirm('保存済みの回答を消して最初から始めますか？')) return;
      const theme = state.uiTheme;
      state = fresh();
      reviewing = false;
      if (target.dataset.action === 'skip-guide') {
        state.uiTheme = theme;
        go(1);
      } else showThemeChooser();
      break;
    }
    case 'resume': go(state.resume || 1); break;
    case 'top': reviewing = false; go(0); break;
    case 'theme-back': go(0); break;
    case 'more-anchors':
      state.expandedAnchors = true;
      save();
      render();
      app.querySelector('.story-choices [data-choice]:nth-child(4)')?.focus();
      break;
    case 'story-select': turnPage(15, 'select'); break;
    case 'card-select': turnPage(9, 'select'); break;
    case 'back':
      if ((page === 9 || page === 15) && storyStage === 'select') go(page, false, 'intro');
      else if (page === 10) go(9, false, 'select');
      else if (page === 16) go(15, false, 'select');
      else go(page - 1);
      break;
    case 'next': turnPage(page + 1); break;
    case 'review': reviewing = true; go(1); break;
    case 'result': {
      const targetPage = firstIncomplete();
      reviewing = targetPage < 20;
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
