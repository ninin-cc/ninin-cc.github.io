(() => {
  'use strict';

  const labels = items => items.map(item => item.label);
  const idMap = items => Object.fromEntries(items.map(item => [item.label, item.id]));
  const keywordMap = items => Object.fromEntries(items.filter(item => item.keyword).map(item => [item.label, item.keyword]));

  // 採点対象の選択肢は、表示順や文言ではなく安定IDで管理する。
  const futureItems = [
    { id: 'future_expand', keyword: '規模拡大', label: '規模や活動範囲が広がるムレ' },
    { id: 'future_transform', keyword: '組織変革', label: 'あり方を変え、新しい未来をつくるムレ' },
    { id: 'future_new_value', keyword: '価値創造', label: '今までにない役割や価値を生み出すムレ' },
    { id: 'future_new_field', keyword: '新地開拓', label: '新しい分野や可能性に挑戦するムレ' },
    { id: 'future_align_principles', keyword: '理念共有', label: '理念や目的を共有し、同じ方向へ進むムレ' },
    { id: 'future_execute_plan', keyword: '計画遂行', label: '計画したことを着実に実行するムレ' },
    { id: 'future_improve_performance', keyword: '成果向上', label: '課題を改善し、成果を積み重ねるムレ' },
    { id: 'future_complete_role', keyword: '使命完遂', label: '今の役割や目標をやり遂げるムレ' },
    { id: 'future_cooperate', keyword: '相互協力', label: '仲間が互いに理解し、協力するムレ' },
    { id: 'future_respect', keyword: '相互尊重', label: '一人ひとりを尊重し、支え合うムレ' },
    { id: 'future_growth', keyword: '相互成長', label: '人が育ち、互いの力を生かすムレ' },
    { id: 'future_external_cooperation', keyword: '組織連携', label: '他のムレと良い関係を築き、協力するムレ' },
    { id: 'future_stabilize', keyword: '安定運営', label: '変化やリスクを捉え、安定して活動するムレ' },
    { id: 'future_resources', keyword: '環境整備', label: '必要な環境や資源が整ったムレ' },
    { id: 'future_flexible', keyword: '状況適応', label: '状況に応じて、活動の仕方を柔軟に整えるムレ' },
    { id: 'future_reorganize', keyword: '体制調整', label: '役割や規模が、現在の活動に合うように整えられたムレ' }
  ];

  const valueItems = [
    { id: 'value_possibility', label: '新しい可能性' },
    { id: 'value_principles', label: '理念・目的・信念' },
    { id: 'value_trust', label: '信頼関係' },
    { id: 'value_observation', label: '現場や周囲の状況把握' },
    { id: 'value_future', label: '目指したい未来' },
    { id: 'value_execution', label: '計画の実行性' },
    { id: 'value_cooperation', label: '仲間同士の協力' },
    { id: 'value_risk', label: '変化の兆し・リスクへの気づき' },
    { id: 'value_challenge', label: '挑戦できる自由' },
    { id: 'value_evidence', label: '判断基準・根拠' },
    { id: 'value_respect', label: '一人ひとりの尊重' },
    { id: 'value_resources', label: '活動に必要な設備や資源' },
    { id: 'value_creation', label: '新しい発想や価値' },
    { id: 'value_results', label: '成果・品質' },
    { id: 'value_growth', label: '一人ひとりの成長' },
    { id: 'value_environment', label: '円滑に活動できる職場環境' },
    { id: 'value_expansion', label: '活動の広がり' },
    { id: 'value_expertise', label: '知識・技術・専門性' },
    { id: 'value_wellbeing', label: '心身の健康と支え合い' },
    { id: 'value_stability', label: '活動を続けられる安定した状態' }
  ];

  const actionItems = [
    { id: 'action_discover', label: '新しい可能性を見つける' },
    { id: 'action_principles', label: '理念や目的を確かめ、共有する' },
    { id: 'action_listen', label: '一人ひとりの話を聴く' },
    { id: 'action_observe', label: '現場を観察し、変化や課題の兆しを捉える' },
    { id: 'action_vision', label: 'これからの未来を描く' },
    { id: 'action_goals', label: '目標と優先順位を明確にする' },
    { id: 'action_dialogue', label: '互いの考えを伝え合える場をつくる' },
    { id: 'action_risk', label: 'リスクや不安定さの要因を整理する' },
    { id: 'action_propose', label: '新しい方法を提案する' },
    { id: 'action_plan', label: '実行計画を立てる' },
    { id: 'action_cooperate', label: '仲間同士が協力できる関係をつくる' },
    { id: 'action_resources', label: '活動に必要な設備や資源を整備する' },
    { id: 'action_create', label: '今までにないものを生み出す' },
    { id: 'action_progress', label: '進捗を確認し、実行方法を改善する' },
    { id: 'action_growth', label: '知識や経験を伝え、成長を支える' },
    { id: 'action_environment', label: '円滑に活動できる環境を整備する' },
    { id: 'action_challenge', label: '新しいことに挑戦する' },
    { id: 'action_rules', label: '判断基準やルールをつくる' },
    { id: 'action_connect', label: '人と人をつなぎ、対話を助ける' },
    { id: 'action_obstacles', label: '活動を妨げる障害を見つけ、取り除く' }
  ];

  const conflictDefs = [
    {
      id: 'conflict_group_scope',
      title: '今のムレと上位のムレ',
      text: 'あなたのムレには、非常に優秀なメンバーがいます。別のムレから異動の相談がありました。異動すると今のムレの成果は一時的に下がりますが、上位のムレ全体の成果は高まる可能性があります。本人も異動に関心を持っています。',
      choices: [
        { id: 'group_open_possibility', label: '今のムレの一時的な成果低下を受け入れ、本人の異動を後押しする' },
        { id: 'group_plan_transition', label: '今のムレの目標達成を優先し、異動は今期終了まで延期する' },
        { id: 'group_dialogue', label: '本人の意思を優先して異動を認め、残る仲間の負担増を引き受ける' },
        { id: 'group_prepare_conditions', label: '現在の人員では異動できないと判断し、後任を確保できるまで見送る' }
      ]
    },
    {
      id: 'conflict_results_health',
      title: '成果と心身の健康',
      text: 'ムレの目標達成まで、あと少しです。しかし、メンバーには疲労が見え始めています。今のペースなら達成できる可能性がありますが、負担も大きくなります。',
      choices: [
        { id: 'health_new_method', label: '今期目標の未達を受け入れ、新しい方法の試行へ切り替える' },
        { id: 'health_replan', label: '約束した目標達成を優先し、期間を区切って今のペースを続ける' },
        { id: 'health_dialogue', label: 'メンバーの健康を優先し、目標の未達と納期延期を受け入れる' },
        { id: 'health_adjust_environment', label: '疲労が強い業務を止め、達成する目標の範囲を縮小する' }
      ]
    },
    {
      id: 'conflict_stability_challenge',
      title: '安定と挑戦',
      text: '現在のムレは安定した成果を出しています。新しい方法に挑戦すれば、さらに大きな成果を得られる可能性があります。ただし、成功の保証はありません。',
      choices: [
        { id: 'stability_challenge', label: '現在の安定が崩れるリスクを引き受け、新しい方法へ切り替える' },
        { id: 'stability_plan_trial', label: '現在の成果と計画を守り、新しい挑戦は今期は見送る' },
        { id: 'stability_cooperate', label: 'メンバーの不安を優先し、十分な合意が得られるまで挑戦を延期する' },
        { id: 'stability_prepare', label: '通常業務の一部を縮小し、限定的な試行へ人員と資源を移す' }
      ]
    },
    {
      id: 'conflict_short_long',
      title: '短期の成果と長期の発展',
      text: '今期の目標を確実に達成するには、将来に向けた育成や研究の時間を減らす必要があります。未来への投資を続けると、今期の成果は届かないかもしれません。',
      choices: [
        { id: 'horizon_prioritize_future', label: '今期目標の未達を受け入れ、将来へ向けた研究投資を守る' },
        { id: 'horizon_replan', label: '今期目標の達成を優先し、研究と育成を一時中断する' },
        { id: 'horizon_dialogue', label: '今期の成果を下げても、メンバーの育成時間を守る' },
        { id: 'horizon_reallocate', label: '投資対象を一つに絞り、それ以外の研究や育成を見送る' }
      ]
    },
    {
      id: 'conflict_rules_possibility',
      title: 'ルールと新しい可能性',
      text: '現場から、今のルールでは実現できない新しい提案が出ました。可能性はありますが、例外を認めると公平性や安全性に影響するかもしれません。',
      choices: [
        { id: 'rule_advance_possibility', label: '公平性や安全性への批判を引き受け、例外として提案を進める' },
        { id: 'rule_revise_plan', label: '現在のルールを優先し、新しい提案は採用しない' },
        { id: 'rule_dialogue', label: '関係者の納得を優先し、合意が得られるまで提案を保留する' },
        { id: 'rule_prepare_trial', label: '既存業務の一部を止め、安全条件を整える限定試行へ資源を移す' }
      ]
    },
    {
      id: 'conflict_self_members',
      title: '自分の意思とメンバーの意思',
      text: 'あなたには進みたい方向がありますが、メンバーの多くは別の方向を望んでいます。どちらにも、ムレを良くしたいという理由があります。',
      choices: [
        { id: 'will_new_direction', label: '自分が信じる新しい方向を選び、反発や離脱の可能性を引き受ける' },
        { id: 'will_show_principles', label: '共有してきた理念と方針を優先し、自分とメンバー双方の希望を退ける' },
        { id: 'will_dialogue', label: 'メンバーの意思を優先し、自分が進みたかった方向を手放す' },
        { id: 'will_adjust_process', label: '判断を延期して状況を観察し、機会を逃す可能性を引き受ける' }
      ]
    }
  ];

  const firstStepItems = [
    { id: 'first_propose', label: '新しい取り組みを一つ提案する' },
    { id: 'first_share_principles', label: '理念や目的を確認し、仲間に伝える' },
    { id: 'first_listen', label: 'メンバーが今後やりたいことを聴く' },
    { id: 'first_observe', label: '現場を観察し、変化や課題の兆しを一つ見つける' },
    { id: 'first_future_idea', label: 'ムレの未来について新しい案を一つ書き出す' },
    { id: 'first_set_plan', label: '実行することと期限を一つ決める' },
    { id: 'first_start_dialogue', label: '仲間と協力するための対話を始める' },
    { id: 'first_risk', label: '活動上のリスクを一つ整理する' },
    { id: 'first_try_challenge', label: '小さな挑戦を一つ試してみる' },
    { id: 'first_check_progress', label: '計画の進捗を確認し、改善点を一つ決める' },
    { id: 'first_share_experience', label: '自分の知識や経験を仲間に共有する' },
    { id: 'first_prepare_resource', label: '活動に必要な環境や資源を一つ整備する' }
  ];

  const conflicts = conflictDefs.map(({ choices, ...item }) => ({
    ...item,
    options: labels(choices),
    optionIds: idMap(choices)
  }));

  window.LS_DATA = {
    schemaVersion: 11,
    steps: [
      { no: 1, title: 'ムレを選ぶ', color: 'orange', lead: 'まずは、あなたが働きかけたい「ムレ」を見つめます。' },
      { no: 2, title: '未来を選ぶ', color: 'sky', lead: '可能性、実行、関係性、状況への洞察から、望む未来を選びます。' },
      { no: 3, title: '価値を選ぶ', color: 'pink', lead: 'どれも大切。その中で、今の優先順位を見つけます。' },
      { no: 4, title: '行動を選ぶ', color: 'orange', lead: '役職や能力を脇に置き、今したい働きかけを選びます。' },
      { no: 5, title: '葛藤の中で選ぶ', color: 'navy', lead: '正解のない場面で、今の自分が選びたい道を見つめます。' },
      { no: 6, title: '自分の意思を確認する', color: 'sky', lead: '選択をひとつの言葉に結び直します。' }
    ],
    groups: [
      '自分のチーム', '自分の課', '自分の店舗', '自分のプロジェクト', '自分の部', '自分のエリア', '自分の本部',
      '自分の会社', '自分の企業グループ', '会社以外のビジネス上のムレ', 'その他'
    ],
    directGroups: ['チーム', '課', '店舗', 'プロジェクト', '部', 'エリア', '本部', '会社', '特定のムレには所属していない', 'その他'],
    futures: labels(futureItems),
    values: labels(valueItems),
    actions: labels(actionItems),
    conflicts,
    firstSteps: labels(firstStepItems),
    keywords: {
      futures: keywordMap(futureItems)
    },
    optionIds: {
      futures: idMap(futureItems),
      values: idMap(valueItems),
      actions: idMap(actionItems),
      firstSteps: idMap(firstStepItems)
    }
  };
})();
