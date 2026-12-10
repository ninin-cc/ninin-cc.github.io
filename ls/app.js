(() => {
  'use strict';

  const DATA = window.LS_DATA;
  const STORE_KEY = 'leadership-work-v1';
  const CHARS = {
    refrem: { name: 'リフレム', img: 'https://ninin-cc.github.io/cq/img/rf.png' },
    haruka: { name: 'ハルカ', img: 'https://ninin-cc.github.io/cq/img/hr.png' }
  };
  const FINAL_REFLECTION_QUESTION = 'そなたとは正反対のリーダーシップを発揮している者と、同じ職場で働くことになったら、そなたはどのような行動をするかのぅ？';
  const BUSINESS_FINAL_REFLECTION_QUESTION = 'あなたとは正反対のリーダーシップを発揮している人と、同じ職場で働くことになったら、あなたはどのような行動をとりますか？';
  const COLOR_GRAPH_MIN = -10;
  const COLOR_GRAPH_MAX = 50;
  const FUTURE_LABEL_MIGRATIONS = Object.freeze({
    '規模や活動範囲を広げたい': '規模や活動範囲が広がるムレ',
    '理念や目的を共有し、同じ方向へ進みたい': '理念や目的を共有し、同じ方向へ進むムレ',
    '仲間が互いを理解し、協力できるムレにしたい': '仲間が互いに理解し、協力するムレ',
    '変化やリスクを捉え、安定して活動できるムレにしたい': '変化やリスクを捉え、安定して活動するムレ',
    'ムレのあり方を変え、新しい未来をつくりたい': 'あり方を変え、新しい未来をつくるムレ',
    '計画したことを着実に実行できるムレにしたい': '計画したことを着実に実行するムレ',
    '一人ひとりが尊重され、支え合えるムレにしたい': '一人ひとりを尊重し、支え合うムレ',
    '必要な環境や資源が整ったムレにしたい': '必要な環境や資源が整ったムレ',
    '今までにない役割や価値を生み出したい': '今までにない役割や価値を生み出すムレ',
    '課題を改善し、成果を積み重ねたい': '課題を改善し、成果を積み重ねるムレ',
    '人が育ち、互いの力を生かせるムレにしたい': '人が育ち、互いの力を生かすムレ',
    '状況に応じて、活動の仕方を柔軟に整えたい': '状況に応じて、活動の仕方を柔軟に整えるムレ',
    '新しい分野や可能性へ挑戦したい': '新しい分野や可能性に挑戦するムレ',
    '今のムレの役割や目標をやり遂げたい': '今の役割や目標をやり遂げるムレ',
    '他のムレと良い関係を築き、協力したい': '他のムレと良い関係を築き、協力するムレ',
    '状況に合う役割や規模へ再編したい': '役割や規模が、現在の活動に合うように整えられたムレ',
    '状況に合う役割や規模に再編するムレ': '役割や規模が、現在の活動に合うように整えられたムレ',
    '状況に応じて、役割や規模を適切に整えるムレ': '役割や規模が、現在の活動に合うように整えられたムレ'
  });
  const migrateFutureLabel = value => FUTURE_LABEL_MIGRATIONS[value] || value;

  function colorGraphWidth(score) {
    const normalized = (Number(score) - COLOR_GRAPH_MIN) / (COLOR_GRAPH_MAX - COLOR_GRAPH_MIN) * 100;
    return Math.max(0, Math.min(100, normalized));
  }

  const defaultState = () => ({
    schemaVersion: 11,
    uiTheme: 'story',
    page: 0,
    resumePage: null,
    lorePage: null,
    theoryOpen: false,
    workshopOpen: false,
    reviewingFromResult: false,
    migrationNotice: '',
    answers: {
      groupFirst: '', directGroup: '', futures6: [], futures: [], futurePrimary: '',
      values6: [], values2: [],
      actions6: [], actions3: [], actionPrimary: '',
      conflicts: [], groupFinal: '', firstStep: '', otherTexts: {}, customDeclaration: ''
    }
  });

  let state = loadState();
  const query = new URLSearchParams(window.location.search);
  const storyAlias = query.has('m');
  const normalAlias = query.has('c');
  const requestedTheme = storyAlias === normalAlias ? query.get('mode') : storyAlias ? 'story' : 'business';
  const hasRequestedTheme = requestedTheme === 'business' || requestedTheme === 'story';
  if (hasRequestedTheme) state.uiTheme = requestedTheme;
  const app = document.querySelector('#app');
  const siteFooter = document.querySelector('.site-footer');

  function loadState(transferData) {
    try {
      const saved = transferData ?? JSON.parse(localStorage.getItem(STORE_KEY));
      if (!saved?.answers) return defaultState();
      const restored = { ...defaultState(), ...saved, answers: { ...defaultState().answers, ...saved.answers } };
      restored.uiTheme = saved.uiTheme === 'business' ? 'business' : 'story';
      restored.page = Number(saved.page === 0 && saved.resumePage ? saved.resumePage : saved.page) || 0;
      restored.answers.otherTexts = { ...(saved.answers.otherTexts || {}) };
      restored.answers.customDeclaration = typeof saved.answers.customDeclaration === 'string' ? saved.answers.customDeclaration : '';
      const savedSchema = Number(saved.schemaVersion || 1);
      let returnPage = null;
      if (savedSchema < 2) {
        restored.answers.values2 = [];
        if (restored.page === 8) restored.page = 7;
        else if (restored.page >= 9) restored.page -= 1;
        restored.schemaVersion = 2;
      }
      if (savedSchema < 3) {
        if (restored.page >= 19) restored.page = 19;
        delete restored.answers.confirmation;
        restored.schemaVersion = 3;
      }
      if (savedSchema < 4) restored.schemaVersion = 4;
      if (savedSchema < 5) restored.schemaVersion = 5;
      if (savedSchema < 6) {
        const hasOldScoredAnswers = [
          restored.answers.values5, restored.answers.values2, restored.answers.actions6,
          restored.answers.actions3, restored.answers.conflicts
        ].some(value => Array.isArray(value) && value.length) || restored.answers.actionPrimary || restored.answers.firstStep;
        if (hasOldScoredAnswers) {
          restored.answers.values5 = [];
          restored.answers.values2 = [];
          restored.answers.actions6 = [];
          restored.answers.actions3 = [];
          restored.answers.actionPrimary = '';
          restored.answers.conflicts = [];
          restored.answers.firstStep = '';
          returnPage = 6;
          restored.migrationNotice = '彩り算出をVer.0.2へ更新しました。以前の回答へ誤った配点を適用しないため、続きから始める場合はSTEP03「価値を選ぶ」から再回答してください。';
        }
        restored.schemaVersion = 6;
      }
      if (savedSchema < 7) {
        const hasOldScoredAnswers = [
          restored.answers.futures, restored.answers.values5, restored.answers.values2,
          restored.answers.actions6, restored.answers.actions3, restored.answers.conflicts
        ].some(value => Array.isArray(value) && value.length) || restored.answers.futurePrimary || restored.answers.actionPrimary || restored.answers.firstStep;
        if (hasOldScoredAnswers) {
          restored.answers.futures = [];
          restored.answers.futurePrimary = '';
          restored.answers.values5 = [];
          restored.answers.values2 = [];
          restored.answers.actions6 = [];
          restored.answers.actions3 = [];
          restored.answers.actionPrimary = '';
          restored.answers.conflicts = [];
          restored.answers.firstStep = '';
          returnPage = 4;
          restored.migrationNotice = '4つの彩りの定義と選択肢をVer.0.3へ更新しました。以前の回答へ異なる配点を適用しないため、続きから始める場合はSTEP02「未来を選ぶ」から再回答してください。';
        }
        restored.schemaVersion = 7;
      }
      if (savedSchema < 8) {
        const hasOldFuturePath = [
          restored.answers.futures, restored.answers.values5, restored.answers.values2,
          restored.answers.actions6, restored.answers.actions3, restored.answers.conflicts
        ].some(value => Array.isArray(value) && value.length) || restored.answers.futurePrimary || restored.answers.actionPrimary || restored.answers.firstStep || restored.page > 4;
        if (hasOldFuturePath) {
          restored.answers.futures6 = [];
          restored.answers.futures = [];
          restored.answers.futurePrimary = '';
          restored.answers.values5 = [];
          restored.answers.values2 = [];
          restored.answers.actions6 = [];
          restored.answers.actions3 = [];
          restored.answers.actionPrimary = '';
          restored.answers.conflicts = [];
          restored.answers.groupFinal = '';
          restored.answers.firstStep = '';
          returnPage = 4;
          restored.migrationNotice = 'STEP02「未来を選ぶ」を6→3→1の3段階選択へ更新しました。続きから始める場合は、STEP02から再回答してください。';
        }
        restored.schemaVersion = 8;
      }
      if (savedSchema < 9) {
        restored.schemaVersion = 9;
      }
      if (savedSchema < 10) {
        const hasOldValuePath = (Array.isArray(restored.answers.values5) && restored.answers.values5.length)
          || (Array.isArray(restored.answers.values2) && restored.answers.values2.length)
          || restored.page > 7;
        if (hasOldValuePath) {
          restored.answers.values6 = [];
          restored.answers.values2 = [];
          restored.answers.actions6 = [];
          restored.answers.actions3 = [];
          restored.answers.actionPrimary = '';
          restored.answers.conflicts = [];
          restored.answers.groupFinal = '';
          restored.answers.firstStep = '';
          returnPage = 7;
          restored.migrationNotice = 'STEP03「価値を選ぶ」を6→2の段階選択へ更新しました。続きから始める場合は、STEP03から再回答してください。';
        }
        delete restored.answers.values5;
        restored.schemaVersion = 10;
      }
      if (savedSchema < 11) {
        const hasOldConflictPath = (Array.isArray(restored.answers.conflicts) && restored.answers.conflicts.length)
          || restored.page > 11;
        if (hasOldConflictPath) {
          restored.answers.conflicts = [];
          restored.answers.groupFinal = '';
          restored.answers.firstStep = '';
          restored.reviewingFromResult = false;
          returnPage = returnPage === null ? 12 : Math.min(returnPage, 12);
          restored.migrationNotice = 'STEP05「葛藤の中で選ぶ」の場面と選択肢を更新しました。続きから始める場合は、STEP05から再回答してください。';
        }
        restored.schemaVersion = 11;
      }
      restored.answers.futures6 = (restored.answers.futures6 || []).map(migrateFutureLabel);
      restored.answers.futures = (restored.answers.futures || []).map(migrateFutureLabel);
      restored.answers.futurePrimary = migrateFutureLabel(restored.answers.futurePrimary);
      ['groupFirst', 'groupFinal'].forEach(key => {
        if (restored.answers[key] === '会社を越えたビジネス上のムレ') {
          restored.answers[key] = '会社以外のビジネス上のムレ';
        }
      });
      if (restored.answers.groupFirst && !DATA.groups.includes(restored.answers.groupFirst)) {
        restored.answers.groupFirst = '';
        returnPage = 3;
      }
      if (restored.answers.groupFinal && !DATA.groups.includes(restored.answers.groupFinal)) {
        restored.answers.groupFinal = '';
        returnPage = returnPage ?? 18;
      }
      if (restored.answers.directGroup && !DATA.directGroups.includes(restored.answers.directGroup)) {
        restored.answers.directGroup = '';
        returnPage = returnPage === null ? 2 : Math.min(returnPage, 2);
      }
      if (!Array.isArray(restored.answers.futures6)) restored.answers.futures6 = [];
      restored.answers.futures6 = restored.answers.futures6.filter(value => DATA.futures.includes(value));
      if (!Array.isArray(restored.answers.futures)) restored.answers.futures = [];
      restored.answers.futures = restored.answers.futures.filter(value => restored.answers.futures6.includes(value));
      if (restored.answers.futurePrimary && !restored.answers.futures.includes(restored.answers.futurePrimary)) restored.answers.futurePrimary = '';
      if (restored.answers.futures6.length !== 6 && restored.page > 4) {
        returnPage = returnPage === null ? 4 : Math.min(returnPage, 4);
      }
      if (restored.answers.futures.length !== 3 && restored.page > 5) {
        returnPage = returnPage === null ? 5 : Math.min(returnPage, 5);
      }
      if (!restored.answers.futurePrimary && restored.page > 6) {
        returnPage = returnPage === null ? 6 : Math.min(returnPage, 6);
      }
      if (!Array.isArray(restored.answers.values6)) restored.answers.values6 = [];
      restored.answers.values6 = restored.answers.values6.filter(value => DATA.values.includes(value));
      if (restored.answers.values6.length !== 6 && restored.page > 7) {
        returnPage = returnPage === null ? 7 : Math.min(returnPage, 7);
      }
      if (!Array.isArray(restored.answers.values2)) restored.answers.values2 = [];
      restored.answers.values2 = restored.answers.values2.filter(value => restored.answers.values6.includes(value));
      if (restored.answers.values2.length !== 2 && restored.page > 8) {
        returnPage = returnPage === null ? 8 : Math.min(returnPage, 8);
      }
      if (!Array.isArray(restored.answers.actions6)) restored.answers.actions6 = [];
      restored.answers.actions6 = restored.answers.actions6.filter(value => DATA.actions.includes(value));
      if (restored.answers.actions6.length !== 6 && restored.page > 9) {
        returnPage = returnPage === null ? 9 : Math.min(returnPage, 9);
      }
      if (!Array.isArray(restored.answers.actions3)) restored.answers.actions3 = [];
      restored.answers.actions3 = restored.answers.actions3.filter(value => restored.answers.actions6.includes(value));
      if (restored.answers.actions3.length !== 3 && restored.page > 10) {
        returnPage = returnPage === null ? 10 : Math.min(returnPage, 10);
      }
      if (restored.answers.actionPrimary && !restored.answers.actions3.includes(restored.answers.actionPrimary)) {
        restored.answers.actionPrimary = '';
      }
      if (!restored.answers.actionPrimary && restored.page > 11) {
        returnPage = returnPage === null ? 11 : Math.min(returnPage, 11);
      }
      if (!Array.isArray(restored.answers.conflicts)) restored.answers.conflicts = [];
      restored.answers.conflicts = DATA.conflicts.map((item, index) => item.options.includes(restored.answers.conflicts[index]) ? restored.answers.conflicts[index] : '');
      const firstMissingConflict = restored.answers.conflicts.findIndex(answer => !answer);
      if (firstMissingConflict >= 0 && restored.page > 12 + firstMissingConflict) {
        returnPage = returnPage === null ? 12 + firstMissingConflict : Math.min(returnPage, 12 + firstMissingConflict);
      }
      if (returnPage !== null && restored.page > returnPage) restored.page = returnPage;
      if (restored.page > 0) restored.resumePage = restored.page;
      restored.page = 0;
      return restored;
    } catch (_) { return defaultState(); }
  }

  let storageWarningShown = false;
  const HISTORY_STATE_KEY = 'leadershipWorkView';
  let restoringHistory = false;
  let declarationEditing = false;

  function saveState() {
    try {
      if (state.page > 0) state.resumePage = state.page;
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('回答をブラウザへ保存できませんでした:', error);
      if (!storageWarningShown) {
        storageWarningShown = true;
        showToast('回答を保存できない環境です。この画面を閉じずに進めてください。');
      }
      return false;
    }
  }

  function historyView() {
    return {
      page: state.page,
      lorePage: state.lorePage,
      theoryOpen: state.theoryOpen,
      workshopOpen: state.workshopOpen,
      reviewingFromResult: state.reviewingFromResult
    };
  }

  function recordHistory(mode = 'push') {
    if (restoringHistory || !window.history?.[`${mode}State`]) return;
    try {
      window.history[`${mode}State`]({ ...(window.history.state || {}), [HISTORY_STATE_KEY]: historyView() }, '', window.location.href);
    } catch (error) {
      console.warn('ブラウザ履歴を更新できませんでした:', error);
    }
  }

  function applyHistoryView(view) {
    if (!view || typeof view !== 'object') return false;
    state.page = Math.max(0, Math.min(20, Number(view.page) || 0));
    state.lorePage = Number.isInteger(view.lorePage) ? Math.max(0, Math.min(4, view.lorePage)) : null;
    state.theoryOpen = Boolean(view.theoryOpen);
    state.workshopOpen = Boolean(view.workshopOpen);
    state.reviewingFromResult = Boolean(view.reviewingFromResult);
    return true;
  }

  function esc(value = '') {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function isBusinessTheme() { return state.uiTheme === 'business'; }
  function themed(storyText, businessText) { return isBusinessTheme() ? businessText : storyText; }
  function themedOutput(value = '') { return isBusinessTheme() ? String(value).replace(/タメに/g, 'ために') : String(value); }
  function themedReferenceOutput(value = '') {
    const output = themedOutput(value);
    if (!isBusinessTheme()) return output;
    return output
      .replace(/『内なる羅針盤』の魔法/g, '内なる羅針盤')
      .replace(/リフレムからの問い/g, '最後の問い')
      .replace(/正反対のリーダーシップを発揮している者と、同じ職場で働くことになったら、そなたはどのような行動をするかのぅ？/g, BUSINESS_FINAL_REFLECTION_QUESTION);
  }
  function finalReflectionQuestion() { return themed(FINAL_REFLECTION_QUESTION, BUSINESS_FINAL_REFLECTION_QUESTION); }
  function themeToggleLabel() { return isBusinessTheme() ? '物語表示に切替' : '通常表示に切替'; }
  function themeToggleButton(compact = false) {
    return `<button class="theme-toggle${compact ? ' theme-toggle-compact' : ''}" data-action="toggle-theme" type="button" aria-label="${esc(themeToggleLabel())}">${esc(themeToggleLabel())}</button>`;
  }

  function resolvedAnswer(key, value = state.answers[key]) {
    if (value !== 'その他') return value || '';
    const detail = String(state.answers.otherTexts?.[key] || '').trim();
    return detail ? `その他（${detail}）` : 'その他';
  }

  function topbar(progress = 0, label = '', sectionLabel = '内なる羅針盤', selectionStatus = '') {
    return `<div class="progress-dock">
      ${selectionStatus}
      <header class="topbar">
        <button class="top-reset" data-action="go-top" type="button">TOPへ戻る</button>
        <div class="brand">${esc(sectionLabel)}</div>
        ${themeToggleButton(true)}
        <div class="step-count">${esc(label)}</div>
      </header>
      <div class="progress-track" role="progressbar" aria-label="${esc(label || '進捗')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
        <div class="progress-fill" style="width:${progress}%"></div>
      </div>
    </div>`;
  }

  function syncPageShell() {
    document.title = themed('『内なる羅針盤』の魔法｜リーダーシップの彩りを探ろう', '内なる羅針盤｜リーダーシップの彩りを探るワーク');
    const hasReferencePage = state.theoryOpen || state.workshopOpen;
    const isTop = !hasReferencePage && state.lorePage === null && state.page === 0;
    const isResult = !hasReferencePage && state.lorePage === null && state.page === 20;
    if (siteFooter) siteFooter.hidden = !(isTop || isResult);
    document.body.classList.toggle('has-progress', !hasReferencePage && !isTop);
    document.body.classList.toggle('theme-business', isBusinessTheme());
    document.documentElement.classList.toggle('theme-business', isBusinessTheme());
  }

  function isInAppBrowser() {
    return /Line\/?|Instagram|FBAN|FBAV|Twitter|X\/|MicroMessenger|TikTok|BytedanceWebview|GSA|Snapchat|Pinterest/i.test(navigator.userAgent || '');
  }

  function isImagePreviewDevice() {
    return isInAppBrowser() || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function externalBrowserUrl(browser, token) {
    const current = new URL(window.location.href);
    const scheme = current.protocol === 'http:' ? 'http' : 'https';
    if (token && /^[A-Za-z0-9_-]{1,30000}$/.test(token)) current.hash = transferPrefix + token;
    const address = `${current.host}${current.pathname}${current.search}${current.hash}`;
    const isAndroid = /Android/i.test(navigator.userAgent || '');
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');

    if (isAndroid) {
      const packageName = browser === 'edge' ? 'com.microsoft.emmx' : 'com.android.chrome';
      return `intent://${address}#Intent;scheme=${scheme};package=${packageName};S.browser_fallback_url=${encodeURIComponent(current.href)};end`;
    }
    if (isIOS && browser === 'chrome') {
      return `${scheme === 'https' ? 'googlechromes' : 'googlechrome'}://${address}`;
    }
    if (isIOS && browser === 'edge') {
      return `${scheme === 'https' ? 'microsoft-edge-https' : 'microsoft-edge-http'}://${address}`;
    }
    return current.href;
  }

  function setupExternalBrowserPrompt(token) {
    if (!isInAppBrowser()) return;
    const prompt = document.createElement('aside');
    prompt.className = 'external-browser-prompt';
    prompt.setAttribute('aria-label', '端末のブラウザで開く');
    prompt.innerHTML = `<button class="external-browser-close" type="button" aria-label="案内を閉じる">×</button>
      <strong>端末のブラウザで開いてください</strong>
      <p>回答を安全に保存するため、LINEなどのアプリ内ブラウザではなく、ChromeまたはEdgeでの利用をおすすめします。</p>
      <div class="external-browser-actions">
        <button type="button" data-external-browser="chrome">Chromeで開く</button>
        <button type="button" data-external-browser="edge">Edgeで開く</button>
      </div>
      <small>ボタンで開けない場合は、画面右上のメニューから「ブラウザで開く」を選んでください。</small>`;
    prompt.addEventListener('click', event => {
      if (event.target.closest('.external-browser-close')) {
        prompt.remove();
        return;
      }
      const button = event.target.closest('[data-external-browser]');
      if (button) window.location.href = externalBrowserUrl(button.dataset.externalBrowser, token);
    });
    document.body.appendChild(prompt);
  }

  function dialogue(who, text) {
    const c = CHARS[who];
    const right = who === 'haruka';
    return `<div class="dialogue${right ? ' right' : ''}">
      <div class="portrait"><img src="${c.img}" alt="${c.name}" width="72" height="72"></div>
      <div class="bubble"><span class="speaker">${c.name}</span><p>${esc(themedOutput(text))}</p></div>
    </div>`;
  }

  function colorMarks() {
    return '<div class="color-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
  }

  function storyWelcomeDetails(activeIndex = 0) {
    const pageTitles = [
      '人間はなぜムレをつくるのじゃろう？',
      'ムレをより良くするとは？',
      'ムレの中にもムレがある',
      'ムレを導くのは、先頭に立つ者だけ？',
      'おぬしは、どうしたいのじゃ？'
    ];
    const pageTitle = pageTitles[activeIndex] || pageTitles[0];
    return `<section class="welcome-details" aria-labelledby="details-title">
      <div class="details-heading">
        <div class="lore-narrator" aria-label="語り手 リフレム">
          <img src="${CHARS.refrem.img}" alt="リフレム" width="78" height="78">
          <span>リフレム</span>
        </div>
        <div class="details-title-copy">
          <h2 id="details-title">${esc(pageTitle)}</h2>
        </div>
        <span class="lore-heading-balance" aria-hidden="true"></span>
      </div>

      <article class="lore-section">
        <h3>人間は、ずっと昔からムレをつくって生きてきたのじゃ。</h3>
        <p><strong>仲間と一緒に食べ物を探し、<br>危険から身を守り、<br>困ったときには助け合う。</strong></p>
        <p><strong>一人ではできぬことも、<br>ムレをつくることで、<br>できるようになるのじゃ。</strong></p>
        <p><strong>それは現代でも変わらん。会社、本部、部、課、チーム、プロジェクト。現代のビジネスにも、様々なムレが存在しておる。</strong></p>
      </article>

      <article class="lore-section">
        <h3>RIESM<span class="tm-mark" aria-hidden="true">™</span>では、『リーダーシップ』とは『ムレ』をより良くするもの、と定義しておるのじゃ。</h3>
        <p>さて、ムレにとって「より良い状態」とは、どんな状態なのじゃろうか？</p>
        <p>昔の人間であれば、食べ物が十分に得られること、安全な場所が確保されること、仲間と助け合いながら生きていけることじゃった。</p>
        <p><strong>現代に置き換えてみるとどうじゃろう。</strong></p>
        <ul>
          <li>雇用が守られ、生活が安定すること。</li>
          <li>心も身体も健康でいられること。</li>
          <li>仲間同士で助け合えること。</li>
          <li>より多くの成果を生み出し、収益が増えること。</li>
          <li>一人ひとりが成長し、ムレとしてできることが増えていくこと。</li>
        </ul>
        <p><strong>つまり、ムレが維持され、存続し、そして発展していくことじゃな。</strong></p>
        <p>このワークでは、それをムレにとっての「より良い状態」の基本として考えるのじゃ。</p>
      </article>

      <article class="lore-section">
        <h3>ところで、おぬしはいくつのムレに所属しておるかのぅ？</h3>
        <p>例えば……こういうこともあるのぉ。</p>
        <p>課というムレに所属しながら、部というムレにも、本部というムレにも、会社というムレにも所属する。<strong>そうじゃ。ムレの中にムレがあり、その中にもまたムレがあるのじゃ。</strong></p>
        <figure class="concept-figure hierarchy-figure" aria-label="会社の中に本部、本部の中に部、部の中に課がある入れ子構造。同じ人が複数の階層のムレに同時に所属している。">
          <div class="hierarchy-layer company-layer"><span class="layer-name">会社</span>
            <div class="hierarchy-layer hq-layer"><span class="layer-name">本部</span>
              <div class="hierarchy-layer dept-layer"><span class="layer-name">部</span>
                <div class="team-row">
                  <div class="team-box active-team"><strong>A課</strong><span class="mini-people"><i></i><i></i><i></i><i></i></span></div>
                  <div class="team-box"><strong>B課</strong><span class="mini-people"><i></i><i></i><i></i><i></i></span></div>
                  <div class="team-box"><strong>C課</strong><span class="mini-people"><i></i><i></i><i></i><i></i></span></div>
                </div>
              </div>
              <div class="other-dept">他の部</div>
            </div>
          </div>
          <figcaption>同じ人が、複数の階層のムレに同時に所属しておる。</figcaption>
        </figure>
        <p>ここで、少し面白いことがあるぞ。課にとって良いことが、必ずしも部にとって良いこととは限らんのじゃ。</p>
        <p>部を発展させるタメに、ある課を大きくすることもあれば、小さくすることもある。別の課と一つにしたり、その課の役割を終わらせたりすることもあるじゃろう。</p>
        <p><strong>どのムレのタメに考えるかによって、「より良い状態」は変わってくるのじゃよ。</strong></p>
        <p>もちろん、大きなムレを大切にする者が、小さなムレを大切にする者よりも優れているというわけではないぞ。</p>
      </article>

      <article class="lore-section">
        <h3>ムレを導く様々な方法</h3>
        <p><strong>さて…。</strong></p>
        <p><strong>リーダーシップと聞くと、ムレの先頭に立ち、仲間を引っ張っていく姿を思い浮かべるかもしれんのぅ。</strong></p>
        <p><strong>後ろから仲間の背中を押す者もおる。横に並んで、共に歩む者もおる。仲間が安心して歩けるように、道を整える者もおる。まだ誰も知らぬ、新しい道を見つけてくる者もおる。仲間に知恵を授ける者も、疲れた仲間を支える者もおる。</strong></p>
        <figure class="concept-figure guidance-figure" aria-label="前、後ろ、横、内側という四つの位置からムレを導く方法。">
          <div class="guidance-grid">
            <div class="guidance-card"><h4>前から導く</h4><div class="guide-scene guide-front"><b class="flow-arrow">↑</b><i class="person leader"></i><i class="person m1"></i><i class="person m2"></i><i class="person m3"></i><i class="person m4"></i></div><span>方向を示す</span></div>
            <div class="guidance-card"><h4>後ろから導く</h4><div class="guide-scene guide-back"><b class="flow-arrow">↑</b><i class="person leader"></i><i class="person m1"></i><i class="person m2"></i><i class="person m3"></i><i class="person m4"></i></div><span>背中を押す</span></div>
            <div class="guidance-card"><h4>横から導く</h4><div class="guide-scene guide-side"><b class="flow-arrow">↑</b><i class="person leader"></i><i class="person m1"></i><i class="person m2"></i><i class="person m3"></i><i class="person m4"></i></div><span>共に歩む</span></div>
            <div class="guidance-card"><h4>内側から導く</h4><div class="guide-scene guide-inside"><b class="flow-arrow">↑</b><i class="person leader"></i><i class="person m1"></i><i class="person m2"></i><i class="person m3"></i><i class="person m4"></i></div><span>ムレの中で働きかける</span></div>
          </div>
          <figcaption><i class="legend-leader"></i>働きかける人　<i class="legend-member"></i>ムレの仲間</figcaption>
        </figure>
        <p>どれも、ムレをより良い状態へと導く働きかけじゃ。</p>
        <blockquote><strong>リーダーシップとは、ムレの維持・存続・発展を目的として、そのムレをより良い状態へと導く働きかけを指す。</strong></blockquote>
        <p><strong>リーダーシップを発揮するタメに、リーダーという役職に就く必要はないのじゃよ。ムレのどこにおっても、リーダーシップを発揮することはできるのじゃ。</strong></p>
      </article>

      <article class="lore-section">
        <h3>さて、おぬしが今、一番大切にしたいムレは何じゃろう？</h3>
        <p><strong>何を守りたいのか。何を変えたいのか。何を生み出したいのか。そして、そのタメに、おぬし自身は何をしたいのか。これから、いくつかの選択を重ねながら、おぬし自身の意思を少しずつ明らかにしていくぞ。</strong></p>
        <p><strong>正解を探す必要もない。できるか、できないかということも、今は考えなくてよい。大切なのは、おぬしがどうしたいのか、ということじゃ。</strong></p>
        <p class="lore-closing">これは診断では無い。<strong>おぬし自身が、おぬしのリーダーシップを見つける探究なのじゃよ。</strong></p>
      </article>
    </section>`;
  }

  function businessWelcomeDetails(activeIndex = 0) {
    const storyTemplate = document.createElement('template');
    storyTemplate.innerHTML = storyWelcomeDetails(activeIndex);
    const hierarchyFigure = (storyTemplate.content.querySelector('.hierarchy-figure')?.outerHTML || '')
      .replace('所属しておる。', '所属しています。');
    const guidanceFigure = storyTemplate.content.querySelector('.guidance-figure')?.outerHTML || '';
    const pageTitles = [
      '人はなぜムレをつくるのでしょうか？',
      'ムレをより良くするとは？',
      'ムレの中にもムレがある',
      'ムレを導くのは、先頭に立つ人だけでしょうか？',
      'あなたは、どうしたいですか？'
    ];
    const pageTitle = pageTitles[activeIndex] || pageTitles[0];
    return `<section class="welcome-details business-details" aria-labelledby="details-title">
      <div class="details-heading">
        <span class="business-guide-badge" aria-hidden="true">GUIDE</span>
        <div class="details-title-copy"><h2 id="details-title">${esc(pageTitle)}</h2></div>
        <span class="lore-heading-balance" aria-hidden="true"></span>
      </div>

      <article class="lore-section">
        <h3>人は、昔からムレをつくって生きてきました。</h3>
        <p><strong>仲間と一緒に食べ物を探し、危険から身を守り、困ったときには助け合う。</strong></p>
        <p><strong>一人ではできないことも、ムレをつくることで実現できるようになります。</strong></p>
        <p><strong>それは現代でも変わりません。会社、本部、部、課、チーム、プロジェクト。現代のビジネスにも、さまざまなムレが存在しています。</strong></p>
      </article>

      <article class="lore-section">
        <h3>RIESM<span class="tm-mark" aria-hidden="true">™</span>では、『リーダーシップ』を『ムレ』をより良くする働きかけと定義しています。</h3>
        <p>では、ムレにとって「より良い状態」とは、どのような状態でしょうか。</p>
        <p>昔であれば、食べ物が十分に得られること、安全な場所が確保されること、仲間と助け合いながら生きていけることでした。</p>
        <p><strong>現代に置き換えて考えてみましょう。</strong></p>
        <ul>
          <li>雇用が守られ、生活が安定すること。</li>
          <li>心も身体も健康でいられること。</li>
          <li>仲間同士で助け合えること。</li>
          <li>より多くの成果を生み出し、収益が増えること。</li>
          <li>一人ひとりが成長し、ムレとしてできることが増えていくこと。</li>
        </ul>
        <p><strong>つまり、ムレが維持され、存続し、発展していくことです。</strong></p>
        <p>このワークでは、それをムレにとっての「より良い状態」の基本として考えます。</p>
      </article>

      <article class="lore-section">
        <h3>あなたはいくつのムレに所属しているでしょうか。</h3>
        <p>例えば、課に所属しながら、部、本部、会社にも同時に所属していることがあります。ムレの中にムレがあり、その中にもまたムレがあります。</p>
        ${hierarchyFigure}
        <p>ここで重要なのは、課にとって良いことが、必ずしも部にとって良いこととは限らないという点です。</p>
        <p>部を発展させるために、ある課を大きくすることもあれば、小さくすることもあります。別の課と統合したり、その課の役割を終えたりすることもあります。</p>
        <p><strong>どのムレのために考えるかによって、「より良い状態」は変わります。</strong></p>
        <p>大きなムレを大切にする人が、小さなムレを大切にする人より優れているということではありません。</p>
      </article>

      <article class="lore-section">
        <h3>ムレを導くさまざまな方法</h3>
        <p><strong>リーダーシップと聞くと、ムレの先頭に立ち、仲間を引っ張る姿を思い浮かべるかもしれません。</strong></p>
        <p><strong>一方で、後ろから支える人、横に並んで共に歩む人、安心して活動できるように環境を整える人、新しい道を見つける人、知恵を共有する人もいます。</strong></p>
        ${guidanceFigure}
        <p>これらはすべて、ムレをより良い状態へ導く働きかけです。</p>
        <blockquote><strong>リーダーシップとは、ムレの維持・存続・発展を目的として、そのムレをより良い状態へと導く働きかけを指します。</strong></blockquote>
        <p><strong>リーダーシップを発揮するために、リーダーという役職に就く必要はありません。ムレのどこにいても、リーダーシップを発揮することはできます。</strong></p>
      </article>

      <article class="lore-section">
        <h3>あなたが今、一番大切にしたいムレは何でしょうか。</h3>
        <p><strong>何を守りたいのか。何を変えたいのか。何を生み出したいのか。そして、そのために自分自身は何をしたいのか。これから、いくつかの選択を重ねながら、あなた自身の意思を少しずつ明らかにしていきます。</strong></p>
        <p><strong>正解を探す必要はありません。できるか、できないかということも、今は考えなくて構いません。大切なのは、あなたがどうしたいのかということです。</strong></p>
        <p class="lore-closing">これは診断ではありません。<strong>あなた自身のリーダーシップを見つけるための探究です。</strong></p>
      </article>
    </section>`;
  }

  function welcomeDetails(activeIndex = 0) {
    return isBusinessTheme() ? businessWelcomeDetails(activeIndex) : storyWelcomeDetails(activeIndex);
  }

  function welcomeHero() {
    const eyebrow = themed('- RIESM亭での語らい -', 'RIESM™ ワークショップシリーズ');
    const mainTitle = themed('『内なる羅針盤』の魔法', '内なる羅針盤');
    const subTitle = themed('～リーダーシップの彩りを探ろう～', '～リーダーシップの彩りを探るワーク～');
    return `<div class="welcome-hero">
        <div class="welcome-hero-copy">
          ${colorMarks()}
          <p class="eyebrow">${esc(eyebrow)}</p>
          <h1 class="hero-title"><span class="magic-title">${esc(mainTitle)}</span><span class="work-title">${esc(subTitle)}</span></h1>
        </div>
      </div>`;
  }

  function renderWelcome() {
    const hasProgress = Number(state.resumePage) > 0;
    const openingGuide = themed('今日観てみるのは、おぬしの『リーダーシップ』の彩りじゃ。', '今日見つめてみるのは、あなたの『リーダーシップ』の彩りです。');
    const followupGuide = themed('さて…\nおぬしは、どの『ムレ』を、『どうしたい』のかのぅ？', 'あなたは今、どの『ムレ』を、『どうしたい』と考えていますか？');
    app.innerHTML = `<main class="panel"><div class="content welcome">
      ${welcomeHero()}
      <div class="theme-switch-bar">${themeToggleButton()}</div>

      <section class="quick-guide" aria-label="最初に知っておきたいこと">
        ${dialogue('refrem', openingGuide)}
        <div class="definition-grid">
          <article class="definition-card definition-leadership">
            <span class="definition-icon" aria-hidden="true">⚑</span>
            <h2>『リーダーシップ』とは？</h2>
            ${isBusinessTheme()
              ? '<p>ムレの維持・存続・発展を目的として、そのムレをより良い状態へと導く働きかけのことです。</p><p>先頭に立つことだけではありません。後ろから支えること、並んで共に歩むこと、内側から働きかけることもすべてリーダーシップです。</p>'
              : '<p>ムレの維持・存続・発展を目的として、そのムレをより良い状態へと導く働きかけのことじゃ。</p><p>つまり、先頭に立つことだけではない。後ろから支えることも、並んで共に歩むこと、内側から働きかける事もリーダーシップなのじゃよ。</p>'}
          </article>
          <article class="definition-card definition-mure">
            <span class="definition-icon" aria-hidden="true">♟</span>
            <h2>『ムレ』とは？</h2>
            ${isBusinessTheme()
              ? '<p>人は互いに助け合いながら生きるために、集団をつくります。</p><p>このワークでは、会社、本部、部、課、チームなど、ビジネスにおいて人が集まり共に活動する集団を「ムレ」と呼びます。</p>'
              : '<p>人間は、互いに助け合いながら生きるタメに、ムレをつくるのじゃ。</p><p>このワークでは、会社、本部、部、課、チームなど、ビジネスにおいて人が集まり、共に活動する集団を「ムレ」と呼ぶぞ。</p>'}
          </article>
        </div>
        <div class="quick-guide-followup">
          ${dialogue('refrem', followupGuide)}
        </div>
      </section>

      <div class="welcome-bottom">
        ${state.migrationNotice ? `<p class="migration-notice" role="status">${esc(state.migrationNotice)}</p>` : ''}
        <button class="primary" data-action="start">はじめる</button>
        ${hasProgress ? '<button class="ghost welcome-restart" data-action="resume">続きから始める</button><button class="ghost welcome-restart" data-action="save-url">URLで保存する</button>' : ''}
        <button class="skip-guide" data-action="skip-guide">二度目なので説明なしで始める</button>
        <button class="workshop-button" data-action="workshop-open">このアプリをワークで使う場合の注意と使い方</button>
        <button class="theory-button" data-action="theory-open">このワークの理論的背景</button>
      </div>
    </div></main>`;
  }

  function renderTheory() {
    app.innerHTML = `<main class="panel theory-page"><div class="content">
      <div class="theory-nav theory-nav-top"><button class="ghost" data-action="theory-close">TOPへ戻る</button></div>
      <article class="theory-article">${themedReferenceOutput(window.LS_THEORY_HTML || '')}</article>
      <div class="theory-nav"><button class="primary" data-action="theory-close">TOPへ戻る</button></div>
    </div></main>`;
  }

  function renderWorkshop() {
    app.innerHTML = `<main class="panel workshop-page"><div class="content">
      <div class="workshop-nav workshop-nav-top"><button class="ghost" data-action="workshop-close">TOPへ戻る</button></div>
      <article class="workshop-article">${themedReferenceOutput(window.LS_WORKSHOP_HTML || '')}</article>
      <div class="workshop-nav"><button class="primary" data-action="workshop-close">TOPへ戻る</button></div>
    </div></main>`;
  }

  function renderLore() {
    const index = Math.max(0, Math.min(4, Number(state.lorePage) || 0));
    state.lorePage = index;
    app.innerHTML = `${topbar(0, `説明 ${index + 1} / 05`)}<main class="panel lore-reader"><div class="content">
      ${welcomeDetails(index)}
      <div class="lore-pager" aria-label="説明ページ">
        <div class="lore-dots" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<i class="${i === index ? 'active' : ''}"></i>`).join('')}</div>
        <div class="nav-row">
          <button class="ghost" data-action="lore-back">${index === 0 ? 'TOPへ戻る' : '前の説明'}</button>
          <button class="primary" data-action="${index === 4 ? 'lore-finish' : 'lore-next'}">${index === 4 ? 'ワークを始める' : '次の説明'}</button>
        </div>
        <button class="skip-guide" data-action="lore-finish">説明を省略して始める</button>
      </div>
    </div></main>`;
    app.querySelectorAll('.lore-section').forEach((section, i) => { section.hidden = i !== index; });
  }

  function renderIntro() {
    app.innerHTML = `${topbar(2, 'PROLOGUE')}<main class="panel"><div class="content">
      ${welcomeHero()}
      <div class="intro-dialogues">
      ${dialogue('refrem', themed('誰しも、心の中に羅針盤を持っておるのじゃ。\n\n今日は、その羅針盤を一緒にのぞいてみようかのぅ。', '誰しも、心の中に羅針盤を持っています。\n\n今日は、その羅針盤を一緒に見つめてみましょう。'))}
      ${dialogue('haruka', themed('できるかどうかより、まず「どうしたいか」を選んでみましょう♪', '今の自分にできるかどうかよりも、まず「どうしたいか」を基準に選んでみてください。'))}
      </div>
      <div class="nav-row"><button class="ghost" data-action="back">戻る</button><button class="primary" data-action="next">はじめる</button></div>
    </div></main>`;
  }

  const screens = [
    { key: 'directGroup', step: 1, type: 'single', title: 'あなたが今、直接所属している最小単位のムレは何ですか？', note: 'プライベートではなく、ビジネスにおいて考えてください。', options: () => DATA.directGroups, who: 'haruka', talk: '今、直接所属している一番小さなムレを選んでくださいね。', businessTalk: '今、直接所属している一番小さなムレを選んでください。' },
    { key: 'groupFirst', step: 1, type: 'single', title: 'あなたが今、一番大切にしたいムレは何ですか？', note: '', options: () => DATA.groups, who: 'refrem', talk: 'ムレの大きさに優劣はないぞい。おぬしの心が今、どこへ向いておるか……直感で選んでみるのじゃ。', businessTalk: 'ムレの大きさに優劣はありません。今のあなたの関心がどこに向いているか、直感で選んでみてください。' },
    { key: 'futures6', step: 2, type: 'multi', min: 6, max: 6, exact: true, title: 'そのムレを、どんなムレにしたいですか？', note: '必ず6つ選んでください。', noteEmphasis: true, options: () => DATA.futures, who: 'refrem', talk: '実現できるかどうかは、まだ考えずともよい。まずは、おぬし自身が望む未来を6つ選ぶのじゃ。', businessTalk: '実現できるかどうかはいったん脇に置き、あなたが望む未来を6つ選んでください。' },
    { key: 'futures', step: 2, type: 'multi', min: 3, max: 3, exact: true, title: 'その中から、特に望んでいる未来を3つ選んでください。', note: '先ほど選んだ6つの中から、今のあなたが特に望む未来を3つ選びます。', options: () => DATA.futures.filter(option => state.answers.futures6.includes(option)), who: 'haruka', talk: 'その中から、特に望んでいる3つを選んでくださいね。', businessTalk: '先ほど選んだ中から、特に実現したい未来を3つ選んでください。' },
    { key: 'futurePrimary', step: 2, type: 'single', title: 'その中で、最も望んでいる未来はどれですか？', note: '今のあなたに最も近いものを、一つ選びます。', options: () => DATA.futures.filter(option => state.answers.futures.includes(option)), who: 'haruka', talk: 'その中から、一番望んでいる未来を選んでくださいね。', businessTalk: 'その中から、今のあなたが最も実現したい未来を一つ選んでください。' },
    { key: 'values6', step: 3, type: 'multi', min: 6, max: 6, exact: true, title: 'ムレの何を、より良いものにしたいですか？', note: '気になるものを、必ず6つ選んでください。選ばないものも大切でないわけではありません。', options: () => DATA.values, who: 'haruka', talk: 'まずは6つ選んでくださいね。', businessTalk: '今のあなたが大切にしたいものを、まず6つ選んでください。' },
    { key: 'values2', step: 3, type: 'multi', min: 2, max: 2, exact: true, title: '特に大切にしたいものを、2つ選んでください。', note: '先ほど選んだ6つの中から、今のあなたが特に大切にしたい価値を2つ選びます。', options: () => state.answers.values6, who: 'refrem', talk: '一つに絞る必要はないぞい。今のおぬしにとって特に大切な二つを選ぶのじゃ。', businessTalk: '一つに絞る必要はありません。今のあなたにとって特に大切なものを二つ選んでください。' },
    { key: 'actions6', step: 4, type: 'multi', min: 6, max: 6, exact: true, title: 'そのタメに、あなた自身は何をしたいですか？', businessTitle: 'そのために、あなた自身は何をしたいですか？', note: '現在の能力や役職にかかわらず、したい働きかけを必ず6つ選んでください。', options: () => DATA.actions, who: 'refrem', talk: '未来を描くことも、信念を実行へ移すことも、仲間と協力することも、状況を洞察して場を整備することも……すべてリーダーシップじゃ。まずは行いたい働きかけを6つ選ぶのじゃ。', businessTalk: '未来を描くこと、信念を実行へ移すこと、仲間と協力すること、状況を観察して環境を整えることは、すべてリーダーシップです。行いたい働きかけを6つ選んでください。' },
    { key: 'actions3', step: 4, type: 'multi', min: 3, max: 3, exact: true, title: '特に行いたいことを、3つ選んでください。', note: '先ほどの選択から、あなたが力を注ぎたい働きかけを絞ります。', options: () => state.answers.actions6, who: 'haruka', talk: 'その中から、特に行いたい3つを選んでくださいね。', businessTalk: 'その中から、特に力を注ぎたい働きかけを3つ選んでください。' },
    { key: 'actionPrimary', step: 4, type: 'single', title: '最も行いたい働きかけは、どれですか？', note: '今のあなたの意思に、最も近いものを一つ選びます。', options: () => state.answers.actions3, who: 'refrem', talk: 'これが、今のおぬしのリーダーシップの中心になるのじゃ。', businessTalk: '今のあなたのリーダーシップの中心に置きたい働きかけを、一つ選んでください。' }
  ];

  const conflictTalks = [
    { who: 'refrem', text: 'ここからは、二つの大切なものがぶつかる場面じゃ。どの道にも、得るものと手放すものがある。おぬしなら何を選ぶかのぅ。', businessText: 'ここからは、二つの大切な価値がぶつかる場面です。どちらの道にも、得るものと手放すものがあります。あなたなら何を選びますか？' },
    { who: 'haruka', text: '何を優先し、どの負担を引き受けるか。一つ選んでくださいね。', businessText: '何を優先し、どの負担を引き受けるかを考え、一つ選んでください。' },
    { who: 'refrem', text: 'どちらも守れる答えは用意しておらぬ。今のおぬしが引き受けようと思う道を選ぶのじゃ。', businessText: '両方を守れる選択肢はありません。今のあなたが引き受けようと思う道を選んでください。' },
    { who: 'haruka', text: '今の成果と将来への投資。どちらの損失を引き受けるか選んでくださいね。', businessText: '今の成果と将来への投資のうち、どちらを優先し、何を手放すかを選んでください。' },
    { who: 'refrem', text: 'ルールにも、新しい可能性にも価値がある。じゃからこそ、何を優先するかが問われるのじゃ。', businessText: 'ルールにも新しい可能性にも価値があります。だからこそ、何を優先するかが問われます。' },
    { who: 'haruka', text: '自分の意思とメンバーの意思。何を手放すかも含めて選んでくださいね。', businessText: '自分の意思とメンバーの意思のうち、何を優先し、何を手放すかも含めて選んでください。' }
  ];

  function pageMeta() {
    if (state.page < 2 || state.page > 19) return null;
    if (state.page <= 11) return screens[state.page - 2];
    if (state.page <= 17) return { key: `conflict-${state.page - 12}`, step: 5, type: 'conflict', index: state.page - 12 };
    if (state.page === 18) return { key: 'groupFinal', step: 6, type: 'single', title: '改めて、あなたが今、一番大切にしたいムレは何ですか？', note: `最初の回答は「${resolvedAnswer('groupFirst') || '未選択'}」でした。維持しても、変えてもかまいません。`, options: () => DATA.groups, who: 'haruka', talk: 'もう一度、今一番大切にしたいムレを選んでくださいね。', businessTalk: '選択を重ねた今の視点で、もう一度、一番大切にしたいムレを選んでください。' };
    if (state.page === 19) return { key: 'firstStep', step: 6, type: 'single', title: 'まず実施したい「最初の一歩」は何ですか？', note: '小さくても、具体的に動けるものを一つ選びます。', options: () => DATA.firstSteps, who: 'refrem', talk: '意思は、小さな一歩で現実につながるものじゃ。明日からできそうなものを選ぶのじゃぞ。', businessTalk: '意思は、小さな一歩によって現実につながります。明日から実行できそうなものを選んでください。' };
    return null;
  }

  function getStep(stepNo) { return DATA.steps[stepNo - 1]; }

  function selectionStatusMarkup(count, meta) {
    const total = meta.max;
    const diamonds = Array.from({ length: total }, (_, index) =>
      `<span class="selection-diamond${index < count ? ' is-selected' : ''}">${index < count ? '◆' : '◇'}</span>`
    ).join('');
    const label = `${count} 選択中 ／ ${meta.exact ? `${meta.max}つ選択` : `${meta.min}〜${meta.max}つ`}`;
    return `<span class="selection-diamonds" aria-hidden="true">${diamonds}</span><span class="sr-only">${esc(label)}</span>`;
  }
  function progressForPage() { return Math.round(((state.page - 1) / 19) * 100); }

  function renderQuestion(meta) {
    const step = getStep(meta.step);
    const options = meta.options();
    const current = state.answers[meta.key];
    const isMulti = meta.type === 'multi';
    const count = isMulti ? current.length : (current ? 1 : 0);
    const hasOther = options.includes('その他');
    const otherSelected = hasOther && (isMulti ? current.includes('その他') : current === 'その他');
    const otherValue = String(state.answers.otherTexts?.[meta.key] || '');
    const selectionValid = isMulti ? (count >= meta.min && (!meta.exact || count === meta.max)) : Boolean(current);
    const valid = selectionValid && (!otherSelected || Boolean(otherValue.trim()));
    const choiceClass = isMulti ? 'choice multi' : 'choice';
    const groupQuestion = ['groupFirst', 'directGroup', 'groupFinal'].includes(meta.key);
    const futureQuestion = ['futures6', 'futures', 'futurePrimary'].includes(meta.key);
    const gridClass = futureQuestion ? ' two future-grid' : groupQuestion ? ' two' : options.length >= 9 ? ' three' : options.length >= 4 ? ' two' : '';
    const optionHtml = options.map((option, index) => {
      const selected = isMulti ? current.includes(option) : current === option;
      const keyword = futureQuestion ? DATA.keywords?.futures?.[option] : '';
      const content = keyword
        ? `<span class="future-keyword">${esc(keyword)}</span><span class="future-description">${esc(option)}</span>`
        : esc(option);
      return `<button class="${choiceClass}${futureQuestion ? ' future-choice' : ''}${selected ? ' selected' : ''}" data-choice="${index}" aria-pressed="${selected}">${content}</button>`;
    });
    const statusText = isMulti ? selectionStatusMarkup(count, meta) : '';
    const selectionStatus = isMulti ? `<div class="selection-status" role="status">${statusText}</div>` : '';
    const choiceMarkup = optionHtml.map((option, index) => {
      if (options.length < 15 || index === 0 || index % 2 !== 0) return option;
      const columns = [1, 2, 3].filter(count => index % (count * 2) === 0);
      const classes = columns.map(count => `choice-divider-${count}`).join(' ');
      return `<div class="choice-divider ${classes}" aria-hidden="true"></div>${option}`;
    }).join('');
    const nextLabel = meta.key === 'firstStep' ? '結果を見る' : '次へ';
    const returnToResult = state.reviewingFromResult ? '<button class="ghost review-return" data-action="return-result" type="button">結果画面へ戻る</button>' : '';
    const otherEntry = hasOther ? `<div class="other-entry" data-other-entry ${otherSelected ? '' : 'hidden'}>
      <label for="other-${meta.key}">「その他」の内容を入力してください</label>
      <input id="other-${meta.key}" type="text" data-other-input="${meta.key}" value="${esc(otherValue)}" maxlength="80" autocomplete="off" placeholder="具体的なムレを入力">
    </div>` : '';
    const title = isBusinessTheme() && meta.businessTitle ? meta.businessTitle : meta.title;
    const talk = isBusinessTheme() ? (meta.businessTalk || meta.talk) : meta.talk;

    app.innerHTML = `${topbar(progressForPage(), `STEP ${String(meta.step).padStart(2,'0')} / 06`, `STEP ${String(meta.step).padStart(2,'0')}　${step.title}`, selectionStatus)}
      <main class="panel" style="--accent:var(--orange)"><div class="content">
        <h1 class="question-title">${esc(themedOutput(title))}</h1>
        ${meta.note ? `<p class="question-note${meta.noteEmphasis ? ' question-note-prominent' : ''}">${esc(meta.note)}</p>` : ''}
        <div class="choice-grid${gridClass}">${choiceMarkup}</div>
        ${otherEntry}
        ${dialogue(meta.who, talk)}
        ${returnToResult}
        <div class="nav-row"><button class="ghost" data-action="back">戻る</button><button class="primary" data-action="next" ${valid ? '' : 'disabled'}>${nextLabel}</button></div>
      </div></main>`;
  }

  function renderConflict(index) {
    const item = DATA.conflicts[index];
    const step = getStep(5);
    const current = state.answers.conflicts[index] || '';
    const guide = conflictTalks[index];
    const guideText = isBusinessTheme() ? guide.businessText : guide.text;
    const returnToResult = state.reviewingFromResult ? '<button class="ghost review-return" data-action="return-result" type="button">結果画面へ戻る</button>' : '';
    app.innerHTML = `${topbar(progressForPage(), 'STEP 05 / 06', `STEP 05　${step.title}　${index + 1} / ${DATA.conflicts.length}`)}
      <main class="panel" style="--accent:var(--orange)"><div class="content">
        <h1 class="question-title">あなたなら、どうしたいですか？</h1>
        <div class="scenario"><span class="scenario-title">${esc(item.title)}</span>${esc(item.text)}</div>
        <div class="choice-grid two">${item.options.map((o,i) => `<button class="choice${current === o ? ' selected' : ''}" data-choice="${i}" aria-pressed="${current === o}">${esc(o)}</button>`).join('')}</div>
        ${dialogue(guide.who, guideText)}
        ${returnToResult}
        <div class="nav-row"><button class="ghost" data-action="back">戻る</button><button class="primary" data-action="next" ${current ? '' : 'disabled'}>次へ</button></div>
      </div></main>`;
  }

  function normalizeGroupForComparison(value) {
    return String(value || '').trim().replace(/^自分の/, '');
  }

  function normalizeSentenceEnd(value) {
    const body = String(value || '').trim().replace(/[。．.!！?？]+$/u, '');
    return body ? `${body}。` : '';
  }

  function declarationGroup(key) {
    if (state.answers[key] !== 'その他') return resolvedAnswer(key);
    return String(state.answers.otherTexts?.[key] || '').trim() || 'その他';
  }

  function buildDefaultDeclaration(colorResult) {
    const a = state.answers;
    const directGroup = declarationGroup('directGroup');
    const targetGroup = a.groupFinal ? declarationGroup('groupFinal') : declarationGroup('groupFirst');
    const hasDistinctDirectGroup = directGroup
      && directGroup !== '特定のムレには所属していない'
      && normalizeGroupForComparison(directGroup) !== normalizeGroupForComparison(targetGroup);
    const opening = hasDistinctDirectGroup
      ? `私は今、${directGroup}の一員として、${targetGroup}を大切にしたい。`
      : `私は今、${targetGroup}を大切にしたい。`;
    const future = `そのムレを『${a.futurePrimary}』へと近づけていきたい。`;
    const values = `拠り所にするのは、${a.values2[0]}と${a.values2[1]}。`;
    const subactions = a.actions3.filter(action => action !== a.actionPrimary);
    const action = subactions.length
      ? `まずは『${a.actionPrimary}』ことを軸に、${subactions.map(item => `「${item}」`).join('、')}といった働きかけを重ねていく。`
      : `まずは『${a.actionPrimary}』ことを軸に、ムレへ働きかけていく。`;
    const stance = colorResult ? window.LS_COLORS?.buildConflictStance(colorResult) : '';
    const firstStep = `その最初の一歩として、${normalizeSentenceEnd(a.firstStep)}`;
    return [opening, future, values, action, [stance, firstStep].filter(Boolean).join('')].join('\n\n');
  }

  function buildDeclaration(colorResult = calculateColorResult()) {
    return state.answers.customDeclaration || buildDefaultDeclaration(colorResult);
  }

  function declarationHtml(text) {
    return String(text)
      .split(/\n{2,}/)
      .map(paragraph => `<p>${esc(paragraph).replace(/\n/g, '<br>')}</p>`)
      .join('');
  }

  function renderDeclaration(colorResult) {
    const text = themedOutput(buildDeclaration(colorResult));
    const edited = Boolean(state.answers.customDeclaration);
    const editor = declarationEditing
      ? `<div class="declaration-editor">
          <label for="declaration-text">私のリーダーシップを、自分の言葉に整える</label>
          <textarea id="declaration-text" data-declaration-input maxlength="800">${esc(text)}</textarea>
          <div class="declaration-editor-actions">
            <button class="primary" data-action="declaration-save" type="button">保存する</button>
            <button class="secondary" data-action="declaration-reset" type="button">元の文章に戻す</button>
            <button class="ghost" data-action="declaration-cancel" type="button">キャンセル</button>
          </div>
        </div>`
      : `<button class="declaration-edit-button secondary" data-action="declaration-edit" type="button">自分の言葉に整える</button>`;
    return `<div class="declaration-wrap">
      <div class="declaration" aria-label="私のリーダーシップ宣言">${declarationHtml(text)}</div>
      ${edited ? '<p class="declaration-edited-label">自分の言葉に整えました</p>' : ''}
      ${editor}
    </div>`;
  }

  function calculateColorResult() {
    try {
      return window.LS_COLORS?.calculate(state.answers, DATA) || null;
    } catch (error) {
      console.warn('リーダーシップの彩りを計算できませんでした:', error.message);
      return null;
    }
  }

  function modesByScore(result) {
    return [...window.LS_COLORS.MODES].sort((a, b) => result.scores[b] - result.scores[a]);
  }

  function renderLeadershipColors(result, context = {}) {
    if (!result) return '';
    const colors = window.LS_COLORS;
    const descriptions = {
      W: '可能性・未来をひらく',
      K: '理論・信念を実行へ移す',
      N: '関係を育み、協力する',
      A: '状況を洞察し、場を整備する'
    };
    const bars = modesByScore(result).map(mode => {
      const score = result.scores[mode];
      const visualWidth = colorGraphWidth(score);
      return `<div class="color-score-row color-${mode.toLowerCase()}">
        <div class="color-score-label"><strong>${esc(colors.MODE_NAMES[mode])}</strong><span>${esc(descriptions[mode])}</span></div>
        <div class="color-score-track" role="meter" aria-label="${esc(colors.MODE_NAMES[mode])}" aria-valuemin="${COLOR_GRAPH_MIN}" aria-valuemax="${COLOR_GRAPH_MAX}" aria-valuenow="${score.toFixed(4)}"><i style="width:${visualWidth.toFixed(4)}%"></i></div>
      </div>`;
    }).join('');
    const comment = colors.buildComment(result, { ...context, theme: state.uiTheme });
    const title = themed('そなたのリーダーシップの彩り', 'あなたのリーダーシップの彩り');
    return `<section class="leadership-colors" aria-labelledby="leadership-colors-title">
      <p class="colors-kicker">RIESM<span class="tm-mark" aria-hidden="true">™</span> LEADERSHIP COLORS</p>
      <h2 id="leadership-colors-title">${esc(title)}</h2>
      <p class="colors-intro">今回選んだ未来・価値・働きかけ・葛藤場面での判断・最初の一歩に、4つの彩りがどのように含まれているかを表しています。</p>
      <div class="color-score-list">${bars}</div>
      ${dialogue('refrem', comment)}
      <p class="colors-disclaimer">この彩りは、今回のワークで選択された回答に含まれる「<a href="../riesm/index.html#term-modes" target="_blank" rel="noopener noreferrer">RIESM<span class="tm-mark" aria-hidden="true">™</span>の4モード</a>」の要素から作成されています。</p>
    </section>`;
  }

  function buildColorCopyBlock(result, context = {}) {
    if (!result) return '';
    const colors = window.LS_COLORS;
    const heading = themed('そなたのリーダーシップの彩り', 'あなたのリーダーシップの彩り');
    return `\n\n【${heading}】\n${colors.buildComment(result, { ...context, theme: state.uiTheme })}\n\nこの彩りは、今回のワークで選択された回答に含まれる「RIESM™の4モード」の要素から作成されています。\n\n【最後の問い】\n${finalReflectionQuestion()}`;
  }

  function buildCopyText() {
    const a = state.answers;
    const firstGroup = resolvedAnswer('groupFirst');
    const finalGroup = resolvedAnswer('groupFinal');
    const change = firstGroup === finalGroup ? '最初に選んだ意思を、改めて確認しました。' : `「${firstGroup}」から「${finalGroup}」へ、大切にしたいムレが変化しました。`;
    const conflicts = DATA.conflicts.map((c,i) => `・${c.title}：${a.conflicts[i]}`).join('\n');
    const colorResult = calculateColorResult();
    const colorBlock = buildColorCopyBlock(colorResult, { firstGroup, finalGroup });
    return themedOutput(`私のリーダーシップ\n\n${buildDeclaration(colorResult)}${colorBlock}\n\n【私が望む未来】\n${a.futurePrimary}\n\n【特に大切にしたい価値】\n${a.values2.join('、')}\n\n【最も行いたい働きかけ】\n${a.actionPrimary}\n\n【葛藤場面での選択】\n${conflicts}\n\n【私の最初の一歩】\n${a.firstStep}\n\n【ワークを通じた変化】\n${change}\n\nこれは能力や適性の評価ではなく、今の私の意思を見つめた記録です。`);
  }

  function renderResult() {
    const a = state.answers;
    const firstGroup = resolvedAnswer('groupFirst');
    const finalGroup = resolvedAnswer('groupFinal');
    const directGroup = resolvedAnswer('directGroup');
    const changed = firstGroup !== finalGroup;
    const colorResult = calculateColorResult();
    const context = { firstGroup, finalGroup, theme: state.uiTheme };
    const conflictTags = DATA.conflicts.map((c,i) => `<span class="tag">${esc(c.title)}：${esc(a.conflicts[i])}</span>`).join('');
    const reflectionLead = themed(
      'ところで…\n世の中には、そなたとは正反対のリーダーシップを発揮する者もおるのじゃ。\nさて、ここで最後の問いじゃ。',
      '職場には、あなたとは正反対のリーダーシップを発揮する人もいます。\n\nここで一つ、問いを立ててみましょう。'
    );
    const resultListIntro = themed(
      'この下に書いてあるのは、あなたが選んだ選択肢たちです！\n時折ゆっくり見返したり、またこのアプリをやってみてくださいね✨',
      '以下に、今回あなたが選んだ選択肢をまとめました。\n折に触れて見返したり、時間を置いてもう一度取り組んでみてください。'
    );
    const closing = themed(
      'これは、あなたがどんなリーダーであるかを決めるものではありません。\n\nあなたが今、どのムレのタメに、どんなリーダーシップを発揮したいのかを、あなた自身が見つけるためのワークです。\n\nムレをより良い状態にしたいと考え、そのタメに働きかけること。そこから、あなたのリーダーシップは始まります。',
      'これは、あなたがどんなリーダーであるかを決めるものではありません。\n\nあなたが今、どのムレのために、どのようなリーダーシップを発揮したいのかを、自分自身で見つけるためのワークです。\n\nムレをより良い状態にしたいと考え、そのために働きかけること。そこから、あなたのリーダーシップは始まります。'
    );
    app.innerHTML = `${topbar(100, 'COMPLETE')}<main class="panel result">
      <section class="result-head"><p class="result-kicker">YOUR LEADERSHIP</p><h1>私のリーダーシップ</h1>${renderDeclaration(colorResult)}${renderLeadershipColors(colorResult, context)}<div class="result-actions"><button class="primary" data-action="save-image">画像で保存</button><button class="secondary" data-action="copy">結果をコピー</button><button class="secondary" data-action="save-url">URLで保存する</button><button class="secondary result-print" data-action="print">PDF保存</button></div><p class="result-mobile-hint">画像を開いて保存できます。スクリーンショットにも使えます。</p></section>
      <section class="result-body">
        <div class="result-reflection">
          ${dialogue('refrem', reflectionLead)}
          <section class="final-reflection-card" aria-labelledby="final-reflection-title">
            <span class="final-reflection-label">最後の問い</span>
            <h2 id="final-reflection-title">${esc(finalReflectionQuestion())}</h2>
            <p>${esc(themed('この問いには、選択肢を用意しておらぬ。', 'この問いには、選択肢を用意していません。'))}</p>
            <p>${esc(themed('そなた自身で、ゆっくり考えてみておくれ。', 'あなた自身の言葉で、ゆっくり考えてみてください。'))}</p>
          </section>
        </div>
        ${dialogue('haruka', resultListIntro)}
        <div class="result-card first-step"><h2>私の最初の一歩</h2><p>${esc(a.firstStep)}。</p></div>
        <div class="result-card"><h2>葛藤場面で選んだこと</h2><p style="margin-bottom:12px">一貫性や能力を評価するものではありません。場面ごとに、何を守ろうとしたかを振り返る材料です。</p><div class="tags">${conflictTags}</div></div>
        <div class="result-card"><h2>私が大切にしたい価値</h2><div class="tags">${a.values2.map(v => `<span class="tag">${esc(v)}</span>`).join('')}</div></div>
        <div class="result-card"><h2>私が行いたい働きかけ</h2><div class="tags">${a.actions3.map(v => `<span class="tag">${esc(v)}</span>`).join('')}</div></div>
        <div class="result-card"><h2>私が望む未来</h2><p>${esc(a.futurePrimary)}</p></div>
        <div class="result-card"><h2>大切にしたいムレ</h2><p>直接所属するムレ：${esc(directGroup)}<br>最初：${esc(firstGroup)}<br>最後：${esc(finalGroup)}</p></div>
        <div class="result-card"><h2>ワークを通じた変化</h2><p>${changed ? `最初は「${esc(firstGroup)}」、最後は「${esc(finalGroup)}」を選びました。選択の変化は、意思が深まった手がかりです。` : `最初も最後も「${esc(finalGroup)}」を選びました。選択を重ねた上で、今の意思を再確認しました。`}</p></div>
        <div class="restart-area" style="text-align:center;margin-top:12px"><button class="ghost" data-action="review">回答を見直す</button><button class="ghost" data-action="restart">最初からやり直す</button></div>
        <p class="closing">${esc(closing).replace(/\n/g, '<br>')}</p>
        <footer class="result-pdf-credit">
          © 2026 ninin consulting &amp; counseling LLC.
          <a href="https://ninin-cc.github.io/">https://ninin-cc.github.io/</a>
        </footer>
      </section>
    </main>`;
  }

  function render({ preserveScroll = false } = {}) {
    if (state.page !== 20) declarationEditing = false;
    syncPageShell();
    if (state.workshopOpen) renderWorkshop();
    else if (state.theoryOpen) renderTheory();
    else if (state.lorePage !== null) renderLore();
    else if (state.page === 0) renderWelcome();
    else if (state.page === 1) renderIntro();
    else if (state.page === 20) renderResult();
    else {
      const meta = pageMeta();
      if (meta?.type === 'conflict') renderConflict(meta.index);
      else if (meta) renderQuestion(meta);
      else { state.page = 0; saveState(); renderWelcome(); }
    }
    if (!preserveScroll) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  function clearDependent(key) {
    const a = state.answers;
    if (key === 'futures6') {
      a.futures = a.futures.filter(v => a.futures6.includes(v));
      if (!a.futures.includes(a.futurePrimary)) a.futurePrimary = '';
    }
    if (key === 'futures' && !a.futures.includes(a.futurePrimary)) a.futurePrimary = '';
    if (key === 'values6') a.values2 = a.values2.filter(v => a.values6.includes(v));
    if (key === 'actions6') { a.actions3 = a.actions3.filter(v => a.actions6.includes(v)); if (!a.actions3.includes(a.actionPrimary)) a.actionPrimary = ''; }
    if (key === 'actions3' && !a.actions3.includes(a.actionPrimary)) a.actionPrimary = '';
  }

  function invalidateCustomDeclaration() {
    state.answers.customDeclaration = '';
    declarationEditing = false;
  }

  function syncChoiceUi() {
    let options = [];
    let selectedValues = [];
    let valid = false;
    let meta = null;

    if (state.page >= 12 && state.page <= 17) {
      const conflictIndex = state.page - 12;
      options = DATA.conflicts[conflictIndex].options;
      selectedValues = [state.answers.conflicts[conflictIndex]].filter(Boolean);
      valid = selectedValues.length === 1;
    } else {
      meta = pageMeta();
      options = meta.options();
      const current = state.answers[meta.key];
      selectedValues = meta.type === 'multi' ? current : [current].filter(Boolean);
      valid = meta.type === 'multi'
        ? selectedValues.length >= meta.min && (!meta.exact || selectedValues.length === meta.max)
        : selectedValues.length === 1;
      if (selectedValues.includes('その他') && !String(state.answers.otherTexts?.[meta.key] || '').trim()) {
        valid = false;
      }
    }

    app.querySelectorAll('[data-choice]').forEach((choice, index) => {
      const selected = selectedValues.includes(options[index]);
      choice.classList.toggle('selected', selected);
      choice.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });

    const otherEntry = app.querySelector('[data-other-entry]');
    if (otherEntry && meta) {
      const shouldShow = selectedValues.includes('その他');
      const wasHidden = otherEntry.hidden;
      otherEntry.hidden = !shouldShow;
      if (shouldShow && wasHidden) requestAnimationFrame(() => otherEntry.querySelector('input')?.focus());
    }

    const nextButton = app.querySelector('[data-action="next"]');
    if (nextButton) {
      nextButton.disabled = !valid;
    }

    const statuses = app.querySelectorAll('.selection-status');
    if (statuses.length && meta?.type === 'multi') {
      statuses.forEach(status => { status.innerHTML = selectionStatusMarkup(selectedValues.length, meta); });
    }
  }

  function selectChoice(index) {
    if (state.page >= 12 && state.page <= 17) {
      const conflictIndex = state.page - 12;
      state.answers.conflicts[conflictIndex] = DATA.conflicts[conflictIndex].options[index];
    } else {
      const meta = pageMeta();
      const option = meta.options()[index];
      if (meta.type === 'multi') {
        const list = state.answers[meta.key];
        const exists = list.includes(option);
        if (exists) state.answers[meta.key] = list.filter(v => v !== option);
        else if (list.length < meta.max) state.answers[meta.key] = [...list, option];
        else return showToast(`選べるのは${meta.max}つまでです。`);
      } else state.answers[meta.key] = option;
      clearDependent(meta.key);
    }
    invalidateCustomDeclaration();
    saveState();
    syncChoiceUi();
  }

  function next() {
    declarationEditing = false;
    if (state.page === 0) state.page = state.page > 1 ? state.page : 1;
    else state.page = Math.min(20, state.page + 1);
    if (state.page === 20) state.reviewingFromResult = false;
    saveState(); recordHistory('push'); render();
  }

  function back() {
    declarationEditing = false;
    state.page = Math.max(0, state.page - 1);
    saveState(); recordHistory('push'); render();
  }

  function restart() {
    if (!confirm('保存された回答を消して、最初から始めますか？')) return;
    const uiTheme = state.uiTheme;
    state = defaultState();
    state.uiTheme = uiTheme;
    try { localStorage.removeItem(STORE_KEY); } catch (error) { console.warn('保存済み回答を削除できませんでした:', error); }
    if (uiTheme === 'business') saveState();
    recordHistory('replace');
    render();
  }

  function goTop() {
    declarationEditing = false;
    if (state.page > 0) state.resumePage = state.page;
    state.page = 0;
    state.lorePage = null;
    state.theoryOpen = false;
    state.workshopOpen = false;
    state.reviewingFromResult = false;
    saveState();
    recordHistory('push');
    render();
  }

  function beginFresh(withGuide) {
    if (Number(state.resumePage) > 0 && !confirm('保存された回答を消して、最初から始めますか？')) return;
    const uiTheme = state.uiTheme;
    state = defaultState();
    state.uiTheme = uiTheme;
    if (withGuide) state.lorePage = 0;
    else state.page = 1;
    saveState();
    recordHistory('replace');
    render();
  }

  function finishLore() {
    state.lorePage = null;
    state.page = 1;
    saveState();
    recordHistory('push');
    render();
  }

  function firstIncompletePage() {
    const a = state.answers;
    const hasOtherDetail = key => a[key] !== 'その他' || Boolean(String(a.otherTexts?.[key] || '').trim());
    if (!a.directGroup || !hasOtherDetail('directGroup')) return 2;
    if (!a.groupFirst || !hasOtherDetail('groupFirst')) return 3;
    if (!Array.isArray(a.futures6) || a.futures6.length !== 6) return 4;
    if (!Array.isArray(a.futures) || a.futures.length !== 3 || !a.futures.every(value => a.futures6.includes(value))) return 5;
    if (!a.futurePrimary || !a.futures.includes(a.futurePrimary)) return 6;
    if (!Array.isArray(a.values6) || a.values6.length !== 6) return 7;
    if (!Array.isArray(a.values2) || a.values2.length !== 2 || !a.values2.every(value => a.values6.includes(value))) return 8;
    if (!Array.isArray(a.actions6) || a.actions6.length !== 6) return 9;
    if (!Array.isArray(a.actions3) || a.actions3.length !== 3 || !a.actions3.every(value => a.actions6.includes(value))) return 10;
    if (!a.actionPrimary || !a.actions3.includes(a.actionPrimary)) return 11;
    const missingConflict = DATA.conflicts.findIndex((item, index) => !item.options.includes(a.conflicts?.[index]));
    if (missingConflict >= 0) return 12 + missingConflict;
    if (!a.groupFinal || !hasOtherDetail('groupFinal')) return 18;
    if (!a.firstStep) return 19;
    return null;
  }

  function returnToResult() {
    declarationEditing = false;
    const incompletePage = firstIncompletePage();
    if (incompletePage !== null) {
      state.page = incompletePage;
      saveState();
      recordHistory('push');
      render();
      showToast('変更により未選択になった項目があります。ここを回答すると結果へ戻れます。');
      return;
    }
    state.reviewingFromResult = false;
    state.page = 20;
    saveState();
    recordHistory('push');
    render();
  }

  const transferPrefix = '#ls-save=';
  function readTransfer(token) {
    if (!/^[A-Za-z0-9_-]{1,30000}$/.test(token)) throw new Error('Invalid transfer');
    const bytes = Uint8Array.from(atob(token.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
    const { version, data } = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    const defaults = defaultState();
    if (version !== 1 || data?.schemaVersion !== defaults.schemaVersion || !data.answers ||
        !Number.isInteger(data.resumePage) || data.resumePage < 1 || data.resumePage > 20) {
      throw new Error('Invalid transfer data');
    }
    const answers = {};
    for (const [key, value] of Object.entries(defaults.answers)) {
      const saved = data.answers[key];
      if (Array.isArray(value)) {
        if (!Array.isArray(saved) || saved.length > 6 ||
            !saved.every(item => typeof item === 'string' && item.length <= 200)) throw new Error('Invalid answers');
        answers[key] = key === 'conflicts' ? saved : [...new Set(saved)];
      } else if (typeof value === 'string') {
        const limit = key === 'customDeclaration' ? 800 : 200;
        if (typeof saved !== 'string' || saved.length > limit) throw new Error('Invalid answer');
        answers[key] = saved;
      }
    }
    answers.otherTexts = Object.fromEntries(['directGroup', 'groupFirst', 'groupFinal']
      .filter(key => typeof data.answers.otherTexts?.[key] === 'string')
      .map(key => [key, data.answers.otherTexts[key].slice(0, 80)]));
    if (answers.firstStep && !DATA.firstSteps.includes(answers.firstStep)) throw new Error('Invalid first step');
    return loadState({ ...defaults, answers, uiTheme: data.uiTheme, page: data.resumePage,
      reviewingFromResult: data.reviewingFromResult === true });
  }

  function importTransfer(token) {
    let incoming;
    try { incoming = readTransfer(token); }
    catch { return '保存用URLを読み込めませんでした。URL全体をコピーして開いてください。'; }
    if ((state.resumePage || state.page) && !window.confirm('このブラウザの保存済み回答を、URLの回答で上書きしますか？')) return '';
    state = incoming;
    const next = firstIncompletePage() ?? 20;
    state.page = Math.min(state.resumePage, next);
    declarationEditing = false;
    saveState();
    return 'URLの回答を読み込みました。';
  }

  function saveTransferURL() {
    const bytes = new TextEncoder().encode(JSON.stringify({
      version: 1,
      data: { schemaVersion: state.schemaVersion, uiTheme: state.uiTheme, answers: state.answers,
        resumePage: state.page || state.resumePage, reviewingFromResult: state.reviewingFromResult }
    }));
    const token = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
      .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    const current = new URL(location.href);
    const url = ['http:', 'https:'].includes(current.protocol) ? current : new URL('https://ninin-cc.github.io/ls/');
    for (const parameter of ['mode', 'm', 'c']) url.searchParams.delete(parameter);
    url.hash = transferPrefix + token;
    const dialog = document.createElement('dialog');
    dialog.className = 'transfer-dialog';
    dialog.setAttribute('aria-labelledby', 'transfer-title');
    dialog.innerHTML = `<h2 id="transfer-title">URLで保存する</h2>
      <p>このURLをコピーし、別の端末やブラウザで開いてください。URLには回答と宣言文が含まれます。ご自身で保管してください。</p>
      <label for="transfer-url">保存用URL</label>
      <input id="transfer-url" type="text" readonly spellcheck="false">
      <p class="transfer-status" role="status"></p>
      <form method="dialog" class="transfer-actions">
        <button type="button" class="primary">URLをコピー</button>
        <button class="ghost">閉じる</button>
      </form>`;
    const input = dialog.querySelector('input');
    input.value = url.href;
    dialog.querySelector('.primary').addEventListener('click', async () => {
      const status = dialog.querySelector('.transfer-status');
      try {
        await navigator.clipboard.writeText(input.value);
        status.textContent = '保存用URLをコピーしました。';
      } catch {
        input.focus();
        input.select();
        status.textContent = '選択したURLをコピーしてください。';
      }
    });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(buildCopyText());
      showToast('結果をコピーしました');
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = buildCopyText(); document.body.appendChild(area); area.select();
      document.execCommand('copy'); area.remove(); showToast('結果をコピーしました');
    }
  }

  function wrapCanvasText(context, text, maxWidth) {
    const lines = [];
    let line = '';
    Array.from(String(text)).forEach(char => {
      const candidate = line + char;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = char;
      } else {
        line = candidate;
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  function wrapCanvasMultiline(context, text, maxWidth) {
    return String(text).split('\n').flatMap(line => wrapCanvasText(context, line, maxWidth));
  }

  function roundedRectPath(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function showResultImagePreview(url, filename) {
    const dialog = document.createElement('dialog');
    dialog.className = 'result-image-preview';
    dialog.setAttribute('aria-label', '結果画像');
    dialog.innerHTML = '<div class="image-preview-controls"><form method="dialog"><button class="ghost" autofocus>閉じる</button></form><a class="image-preview-save">画像をダウンロード</a></div><p>保存できない場合は画像を長押しするか、スクリーンショットを撮ってください。</p><img alt="私のリーダーシップの宣言文と彩りのグラフ">';
    const download = dialog.querySelector('a');
    download.href = url;
    download.download = filename;
    dialog.querySelector('img').src = url;
    dialog.addEventListener('close', () => {
      dialog.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    }, { once: true });
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  async function saveResultImage() {
    const result = calculateColorResult();
    if (!result) {
      showToast('画像を作成できませんでした');
      return;
    }
    try {
      const business = isBusinessTheme();
      await document.fonts?.ready;
      const colorLogic = window.LS_COLORS;
      const modeDescriptions = {
        W: '可能性・未来をひらく',
        K: '理論・信念を実行へ移す',
        N: '関係を育み、協力する',
        A: '状況を洞察し、場を整備する'
      };
      const width = 1200;
      const margin = 82;
      const contentWidth = width - margin * 2;
      const measureCanvas = document.createElement('canvas');
      const measure = measureCanvas.getContext('2d');
      measure.font = '700 34px "Noto Sans JP", sans-serif';
      const declarationParagraphs = themedOutput(buildDeclaration(result)).split(/\n{2,}/).map(paragraph => wrapCanvasMultiline(measure, paragraph, contentWidth));
      const declarationHeight = declarationParagraphs.reduce((sum, lines) => sum + lines.length * 57, 0) + (declarationParagraphs.length - 1) * 26;
      const disclaimer = 'この彩りは、今回のワークで選択された回答に含まれる「RIESM™の4モード」の要素から作成されています。';
      measure.font = '500 21px "Noto Sans JP", sans-serif';
      const disclaimerLines = wrapCanvasText(measure, disclaimer, contentWidth - 48);
      const height = Math.ceil(80 + 42 + 92 + 42 + declarationHeight + 90 + 70 + colorLogic.MODES.length * 112 + 68 + disclaimerLines.length * 36 + 112);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');

      const background = context.createLinearGradient(0, 0, width, height);
      background.addColorStop(0, business ? '#f4f7fa' : '#071722');
      background.addColorStop(.48, business ? '#ffffff' : '#0c1821');
      background.addColorStop(1, business ? '#edf2f7' : '#201109');
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = business ? '#244c76' : '#d1a64f';
      context.lineWidth = 3;
      roundedRectPath(context, 28, 28, width - 56, height - 56, 18);
      context.stroke();

      let y = 82;
      context.fillStyle = business ? '#315f8d' : '#f0cb78';
      context.font = business ? '700 22px "Noto Sans JP", sans-serif' : '700 22px "DotGothic16", "Noto Sans JP", sans-serif';
      context.letterSpacing = '3px';
      context.fillText('RIESM™  INNER COMPASS', margin, y);
      y += 76;
      context.fillStyle = business ? '#17324d' : '#fff9e7';
      context.font = business ? '700 66px "Noto Sans JP", sans-serif' : '700 66px "DotGothic16", "Noto Sans JP", sans-serif';
      context.letterSpacing = '0px';
      context.fillText('私のリーダーシップ', margin, y);
      y += 42;
      context.strokeStyle = business ? 'rgba(36,76,118,.28)' : 'rgba(232,197,128,.55)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(margin, y);
      context.lineTo(width - margin, y);
      context.stroke();
      y += 58;

      context.fillStyle = business ? '#1f3347' : '#fffdf5';
      context.font = '700 34px "Noto Sans JP", sans-serif';
      declarationParagraphs.forEach((lines, paragraphIndex) => {
        lines.forEach(line => {
          context.fillText(line, margin, y);
          y += 57;
        });
        if (paragraphIndex < declarationParagraphs.length - 1) y += 26;
      });

      y += 40;
      context.strokeStyle = business ? 'rgba(36,76,118,.22)' : 'rgba(232,197,128,.4)';
      context.beginPath();
      context.moveTo(margin, y);
      context.lineTo(width - margin, y);
      context.stroke();
      y += 58;
      context.fillStyle = business ? '#315f8d' : '#f0cb78';
      context.font = business ? '700 20px "Noto Sans JP", sans-serif' : '700 20px "DotGothic16", "Noto Sans JP", sans-serif';
      context.fillText('RIESM™ LEADERSHIP COLORS', margin, y);
      y += 50;
      context.fillStyle = business ? '#17324d' : '#fff9e7';
      context.font = business ? '700 40px "Noto Sans JP", sans-serif' : '700 40px "DotGothic16", "Noto Sans JP", sans-serif';
      context.fillText('私のリーダーシップの彩り', margin, y);
      y += 58;

      modesByScore(result).forEach(mode => {
        const modeColor = colorLogic.MODE_COLORS[mode];
        context.fillStyle = modeColor;
        context.font = business ? '700 28px "Noto Sans JP", sans-serif' : '700 28px "DotGothic16", "Noto Sans JP", sans-serif';
        context.fillText(colorLogic.MODE_NAMES[mode], margin, y);
        const nameWidth = context.measureText(colorLogic.MODE_NAMES[mode]).width;
        context.fillStyle = business ? '#556575' : '#c8c0b6';
        context.font = '500 22px "Noto Sans JP", sans-serif';
        context.fillText(modeDescriptions[mode], margin + nameWidth + 24, y);
        y += 22;
        context.fillStyle = business ? '#dfe6ed' : 'rgba(0,0,0,.62)';
        roundedRectPath(context, margin, y, contentWidth, 25, 13);
        context.fill();
        context.strokeStyle = business ? 'rgba(36,76,118,.22)' : 'rgba(255,255,255,.27)';
        context.lineWidth = 2;
        context.stroke();
        context.fillStyle = modeColor;
        roundedRectPath(context, margin, y, Math.max(8, contentWidth * colorGraphWidth(result.scores[mode]) / 100), 25, 13);
        context.fill();
        y += 82;
      });

      y += 4;
      context.fillStyle = business ? '#ffffff' : 'rgba(0,0,0,.35)';
      roundedRectPath(context, margin, y, contentWidth, disclaimerLines.length * 36 + 48, 10);
      context.fill();
      context.strokeStyle = business ? 'rgba(36,76,118,.25)' : 'rgba(209,166,79,.45)';
      context.stroke();
      y += 38;
      context.fillStyle = business ? '#526272' : '#cfc7bc';
      context.font = '500 21px "Noto Sans JP", sans-serif';
      disclaimerLines.forEach(line => {
        context.fillText(line, margin + 24, y);
        y += 36;
      });
      y += 52;
      context.fillStyle = business ? '#315f8d' : '#d7c397';
      context.font = business ? '700 22px "Noto Sans JP", sans-serif' : '700 22px "DotGothic16", "Noto Sans JP", sans-serif';
      context.textAlign = 'center';
      context.fillText(business ? '内なる羅針盤　— リーダーシップの彩りを探るワーク —' : '『内なる羅針盤』の魔法　～リーダーシップの彩りを探ろう～', width / 2, y);
      context.textAlign = 'left';

      const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG creation failed')), 'image/png'));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const date = new Date();
      const stamp = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('');
      link.href = url;
      link.download = `内なる羅針盤-私のリーダーシップ-${stamp}.png`;
      if (isImagePreviewDevice() || window.matchMedia('(max-width: 700px)').matches) {
        showResultImagePreview(url, link.download);
        return;
      }
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast('結果画像を保存しました');
    } catch (error) {
      console.warn('結果画像を作成できませんでした:', error);
      showToast('画像を作成できませんでした');
    }
  }

  async function copyReflectionQuestions() {
    const text = themedOutput(`私のリーダーシップ 振り返りシート\n\nQ1. ワークを始めたときと比べて、自分のリーダーシップに対する考え方は変わりましたか？\n\nQ2. 自分とは異なるリーダーシップを持つ人に対して、どのように関わりたいですか？\n\nQ3. 明日から、ムレのタメにどんな小さな一歩を踏み出したいですか？`);
    try {
      await navigator.clipboard.writeText(text);
      showToast('振り返りの問いをコピーしました');
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = text; document.body.appendChild(area); area.select();
      document.execCommand('copy'); area.remove(); showToast('振り返りの問いをコピーしました');
    }
  }

  function showToast(message) {
    document.querySelector('.toast')?.remove();
    const node = document.createElement('div'); node.className = 'toast'; node.textContent = message;
    document.body.appendChild(node); setTimeout(() => node.remove(), 2300);
  }

  app.addEventListener('input', event => {
    const input = event.target.closest('[data-other-input]');
    if (input) {
      state.answers.otherTexts[input.dataset.otherInput] = input.value;
      invalidateCustomDeclaration();
      saveState();
      syncChoiceUi();
    }
  });

  app.addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]');
    if (choice) return selectChoice(Number(choice.dataset.choice));
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'start') beginFresh(true);
    else if (action === 'toggle-theme') {
      state.uiTheme = isBusinessTheme() ? 'story' : 'business';
      saveState();
      render({ preserveScroll: true });
    }
    else if (action === 'skip-guide') beginFresh(false);
    else if (action === 'workshop-open') { state.workshopOpen = true; state.theoryOpen = false; saveState(); recordHistory('push'); render(); }
    else if (action === 'workshop-close') { state.workshopOpen = false; state.page = 0; saveState(); recordHistory('push'); render(); }
    else if (action === 'theory-open') { state.theoryOpen = true; state.workshopOpen = false; saveState(); recordHistory('push'); render(); }
    else if (action === 'theory-close') { state.theoryOpen = false; state.page = 0; saveState(); recordHistory('push'); render(); }
    else if (action === 'resume') {
      state.page = Math.max(1, Math.min(20, Number(state.resumePage) || 1));
      state.migrationNotice = '';
      saveState(); recordHistory('push'); render();
    }
    else if (action === 'go-top') goTop();
    else if (action === 'lore-next') { state.lorePage = Math.min(4, state.lorePage + 1); saveState(); recordHistory('push'); render(); }
    else if (action === 'lore-back') {
      if (state.lorePage === 0) goTop();
      else { state.lorePage -= 1; saveState(); recordHistory('push'); render(); }
    }
    else if (action === 'lore-finish') finishLore();
    else if (action === 'next') next();
    else if (action === 'back') back();
    else if (action === 'restart') restart();
    else if (action === 'review') { state.reviewingFromResult = true; state.page = 2; saveState(); recordHistory('push'); render(); }
    else if (action === 'return-result') returnToResult();
    else if (action === 'declaration-edit') { declarationEditing = true; render({ preserveScroll: true }); requestAnimationFrame(() => document.querySelector('[data-declaration-input]')?.focus({ preventScroll: true })); }
    else if (action === 'declaration-save') {
      const input = document.querySelector('[data-declaration-input]');
      state.answers.customDeclaration = String(input?.value || '').replace(/\r\n?/g, '\n').trim();
      declarationEditing = false;
      saveState();
      render({ preserveScroll: true });
      showToast(state.answers.customDeclaration ? '宣言文を保存しました' : '元の文章を表示しました');
    }
    else if (action === 'declaration-reset') {
      state.answers.customDeclaration = '';
      declarationEditing = false;
      saveState();
      render({ preserveScroll: true });
      showToast('元の文章に戻しました');
    }
    else if (action === 'declaration-cancel') { declarationEditing = false; render({ preserveScroll: true }); }
    else if (action === 'save-image') saveResultImage();
    else if (action === 'copy') copyResult();
    else if (action === 'save-url') saveTransferURL();
    else if (action === 'copy-reflection') copyReflectionQuestions();
    else if (action === 'print') {
      const now = new Date();
      const timestamp = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes()]
        .map(value => String(value).padStart(2, '0')).join('');
      const originalTitle = document.title;
      document.title = `RIESM_内なる羅針盤_${timestamp}`;
      window.addEventListener('afterprint', () => { document.title = originalTitle; }, { once: true });
      window.print();
    }
  });

  window.addEventListener('popstate', event => {
    const view = event.state?.[HISTORY_STATE_KEY];
    if (!view || !applyHistoryView(view)) return;
    declarationEditing = false;
    restoringHistory = true;
    saveState();
    render();
    restoringHistory = false;
  });

  document.body.classList.toggle('image-preview-device', isImagePreviewDevice());
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const initialToken = window.lsTransferToken;
  delete window.lsTransferToken;
  setupExternalBrowserPrompt(initialToken);
  const message = initialToken === undefined ? '' : importTransfer(initialToken);
  if (hasRequestedTheme) saveState();
  recordHistory('replace');
  render();
  if (message) showToast(message);
  window.addEventListener('hashchange', () => {
    if (!location.hash.startsWith(transferPrefix)) return;
    const token = location.hash.slice(transferPrefix.length);
    history.replaceState(history.state, '', location.pathname + location.search);
    const message = importTransfer(token);
    recordHistory('replace');
    render();
    if (message) showToast(message);
  });
})();
