(() => {
  'use strict';

  const labels = items => items.map(item => item.label);
  const idMap = items => Object.fromEntries(items.map(item => [item.label, item.id]));

  // 採点対象の選択肢は、表示順や文言ではなく安定IDで管理する。
  const futureItems = [
    { id: 'future_expand', label: '規模や活動範囲を広げたい' },
    { id: 'future_transform', label: 'ムレのあり方を変え、新しい未来をつくりたい' },
    { id: 'future_new_value', label: '今までにない役割や価値を生み出したい' },
    { id: 'future_new_field', label: '新しい分野や可能性へ挑戦したい' },
    { id: 'future_align_principles', label: '理念や目的を共有し、同じ方向へ進みたい' },
    { id: 'future_execute_plan', label: '計画したことを着実に実行できるムレにしたい' },
    { id: 'future_improve_performance', label: '課題を改善し、成果を積み重ねたい' },
    { id: 'future_complete_role', label: '今のムレの役割や目標をやり遂げたい' },
    { id: 'future_cooperate', label: '仲間が互いを理解し、協力できるムレにしたい' },
    { id: 'future_respect', label: '一人ひとりが尊重され、支え合えるムレにしたい' },
    { id: 'future_growth', label: '人が育ち、互いの力を生かせるムレにしたい' },
    { id: 'future_external_cooperation', label: '他のムレと良い関係を築き、協力したい' },
    { id: 'future_stabilize', label: '変化やリスクを捉え、安定して活動できるムレにしたい' },
    { id: 'future_resources', label: '必要な環境や資源が整ったムレにしたい' },
    { id: 'future_flexible', label: '状況に応じて、活動の仕方を柔軟に整えたい' },
    { id: 'future_reorganize', label: '状況に合う役割や規模へ再編したい' }
  ];

  const valueItems = [
    { id: 'value_possibility', label: '新しい可能性' },
    { id: 'value_future', label: '目指したい未来' },
    { id: 'value_challenge', label: '挑戦できる自由' },
    { id: 'value_creation', label: '新しい発想や価値' },
    { id: 'value_expansion', label: '活動の広がり' },
    { id: 'value_principles', label: '理念・目的・信念' },
    { id: 'value_execution', label: '計画の実行性' },
    { id: 'value_evidence', label: '判断基準・根拠' },
    { id: 'value_results', label: '成果・品質' },
    { id: 'value_expertise', label: '知識・技術・専門性' },
    { id: 'value_trust', label: '信頼関係' },
    { id: 'value_cooperation', label: '仲間同士の協力' },
    { id: 'value_respect', label: '一人ひとりの尊重' },
    { id: 'value_growth', label: '一人ひとりの成長' },
    { id: 'value_wellbeing', label: '心身の健康と支え合い' },
    { id: 'value_observation', label: '現場や周囲の状況把握' },
    { id: 'value_risk', label: '変化の兆し・リスクへの気づき' },
    { id: 'value_resources', label: '活動に必要な設備や資源' },
    { id: 'value_environment', label: '円滑に活動できる職場環境' },
    { id: 'value_stability', label: '活動を続けられる安定した状態' }
  ];

  const actionItems = [
    { id: 'action_discover', label: '新しい可能性を見つける' },
    { id: 'action_vision', label: 'これからの未来を描く' },
    { id: 'action_propose', label: '新しい方法を提案する' },
    { id: 'action_create', label: '今までにないものを生み出す' },
    { id: 'action_challenge', label: '新しいことに挑戦する' },
    { id: 'action_principles', label: '理念や目的を確かめ、共有する' },
    { id: 'action_goals', label: '目標と優先順位を明確にする' },
    { id: 'action_plan', label: '実行計画を立てる' },
    { id: 'action_progress', label: '進捗を確認し、実行方法を改善する' },
    { id: 'action_rules', label: '判断基準やルールをつくる' },
    { id: 'action_listen', label: '一人ひとりの話を聴く' },
    { id: 'action_dialogue', label: '互いの考えを伝え合える場をつくる' },
    { id: 'action_cooperate', label: '仲間同士が協力できる関係をつくる' },
    { id: 'action_growth', label: '知識や経験を伝え、成長を支える' },
    { id: 'action_connect', label: '人と人をつなぎ、対話を助ける' },
    { id: 'action_observe', label: '現場を観察し、変化や課題の兆しを捉える' },
    { id: 'action_risk', label: 'リスクや不安定さの要因を整理する' },
    { id: 'action_resources', label: '活動に必要な設備や資源を整備する' },
    { id: 'action_environment', label: '円滑に活動できる環境を整備する' },
    { id: 'action_obstacles', label: '活動を妨げる障害を見つけ、取り除く' }
  ];

  const conflictDefs = [
    {
      id: 'conflict_group_scope',
      title: '今のムレと上位のムレ',
      text: 'あなたのムレには、非常に優秀なメンバーがいます。別のムレから異動の相談がありました。異動すると今のムレの成果は一時的に下がりますが、上位のムレ全体の成果は高まる可能性があります。本人も異動に関心を持っています。',
      choices: [
        { id: 'group_open_possibility', label: '異動を新しい可能性として捉え、後押しする' },
        { id: 'group_plan_transition', label: '上位のムレの方針に照らし、役割と引き継ぎ計画を決める' },
        { id: 'group_dialogue', label: '本人と関係者が納得できるまで対話する' },
        { id: 'group_prepare_conditions', label: '双方の状況と負荷を観察し、異動できる条件を整備する' }
      ]
    },
    {
      id: 'conflict_results_health',
      title: '成果と心身の健康',
      text: 'ムレの目標達成まで、あと少しです。しかし、メンバーには疲労が見え始めています。今のペースなら達成できる可能性がありますが、負担も大きくなります。',
      choices: [
        { id: 'health_new_method', label: '目標を達成する新しい方法を考え、試してみる' },
        { id: 'health_replan', label: '目標と健康の基準を決め、実行計画を見直す' },
        { id: 'health_dialogue', label: 'メンバーと話し合い、互いに支えられる進め方を選ぶ' },
        { id: 'health_adjust_environment', label: '疲労や業務負荷を観察し、作業環境と活動量を調整する' }
      ]
    },
    {
      id: 'conflict_stability_challenge',
      title: '安定と挑戦',
      text: '現在のムレは安定した成果を出しています。新しい方法に挑戦すれば、さらに大きな成果を得られる可能性があります。ただし、成功の保証はありません。',
      choices: [
        { id: 'stability_challenge', label: '新しい方法に積極的に挑戦する' },
        { id: 'stability_plan_trial', label: '試行の目的と判断基準を決め、段階的な実行計画を立てる' },
        { id: 'stability_cooperate', label: 'メンバーと話し合い、協力して挑戦できる方法を選ぶ' },
        { id: 'stability_prepare', label: 'リスクを観察し、試行に必要な環境や資源を整備する' }
      ]
    },
    {
      id: 'conflict_short_long',
      title: '短期の成果と長期の発展',
      text: '今期の目標を確実に達成するには、将来に向けた育成や研究の時間を減らす必要があります。未来への投資を続けると、今期の成果は届かないかもしれません。',
      choices: [
        { id: 'horizon_prioritize_future', label: '将来の可能性を広げる投資を優先する' },
        { id: 'horizon_replan', label: '方針と優先順位を明確にし、実行計画を組み直す' },
        { id: 'horizon_dialogue', label: '関係者と対話し、成果と育成を支え合える方法を考える' },
        { id: 'horizon_reallocate', label: '現在の負荷と資源を観察し、業務環境と配分を調整する' }
      ]
    },
    {
      id: 'conflict_rules_possibility',
      title: 'ルールと新しい可能性',
      text: '現場から、今のルールでは実現できない新しい提案が出ました。可能性はありますが、例外を認めると公平性や安全性に影響するかもしれません。',
      choices: [
        { id: 'rule_advance_possibility', label: 'ルールを越える新しい可能性として提案を進める' },
        { id: 'rule_revise_plan', label: '理念と判断基準に照らし、ルールと実行計画を見直す' },
        { id: 'rule_dialogue', label: '関係者と対話し、公平性について納得できる方法を探す' },
        { id: 'rule_prepare_trial', label: '安全上のリスクを観察し、試行できる条件と環境を整備する' }
      ]
    },
    {
      id: 'conflict_self_members',
      title: '自分の意思とメンバーの意思',
      text: 'あなたには進みたい方向がありますが、メンバーの多くは別の方向を望んでいます。どちらにも、ムレを良くしたいという理由があります。',
      choices: [
        { id: 'will_new_direction', label: '双方の考えを越える新しい方向を提案する' },
        { id: 'will_show_principles', label: '自分の信念と判断基準を示し、方針を決める' },
        { id: 'will_dialogue', label: '互いの理由を聴き、協力できる方向を一緒に探す' },
        { id: 'will_adjust_process', label: 'ムレの状況と反応を観察し、進め方と環境を調整する' }
      ]
    }
  ];

  const firstStepItems = [
    { id: 'first_propose', label: '新しい取り組みを一つ提案する' },
    { id: 'first_future_idea', label: 'ムレの未来について新しい案を一つ書き出す' },
    { id: 'first_try_challenge', label: '小さな挑戦を一つ試してみる' },
    { id: 'first_share_principles', label: '理念や目的を確認し、仲間に伝える' },
    { id: 'first_set_plan', label: '実行することと期限を一つ決める' },
    { id: 'first_check_progress', label: '計画の進捗を確認し、改善点を一つ決める' },
    { id: 'first_listen', label: 'メンバーが今後やりたいことを聴く' },
    { id: 'first_start_dialogue', label: '仲間と協力するための対話を始める' },
    { id: 'first_share_experience', label: '自分の知識や経験を仲間に共有する' },
    { id: 'first_observe', label: '現場を観察し、変化や課題の兆しを一つ見つける' },
    { id: 'first_risk', label: '活動上のリスクを一つ整理する' },
    { id: 'first_prepare_resource', label: '活動に必要な環境や資源を一つ整備する' }
  ];

  const conflicts = conflictDefs.map(({ choices, ...item }) => ({
    ...item,
    options: labels(choices),
    optionIds: idMap(choices)
  }));

  window.LS_DATA = {
    schemaVersion: 7,
    steps: [
      { no: 1, title: 'ムレを選ぶ', color: 'orange', lead: 'まずは、あなたが働きかけたい「ムレ」を見つめます。' },
      { no: 2, title: '未来を選ぶ', color: 'sky', lead: '可能性、実行、関係性、状況への洞察から、望む未来を選びます。' },
      { no: 3, title: '価値を選ぶ', color: 'pink', lead: 'どれも大切。その中で、今の優先順位を見つけます。' },
      { no: 4, title: '行動を選ぶ', color: 'orange', lead: '役職や能力を脇に置き、今したい働きかけを選びます。' },
      { no: 5, title: '葛藤の中で選ぶ', color: 'navy', lead: '正解のない場面で、今の自分が選びたい道を見つめます。' },
      { no: 6, title: '自分の意思を確認する', color: 'sky', lead: '選択をひとつの言葉に結び直します。' }
    ],
    groups: [
      '自分のチーム', '自分の課', '自分の店舗', '自分の本部', '自分の部', '自分のエリア',
      '自分の会社', '自分の企業グループ', '会社以外のビジネス上のムレ', 'その他'
    ],
    directGroups: ['チーム', '課', '店舗', 'プロジェクト', '部', 'エリア', '本部', '会社', '特定のムレには所属していない', 'その他'],
    futures: labels(futureItems),
    values: labels(valueItems),
    actions: labels(actionItems),
    conflicts,
    firstSteps: labels(firstStepItems),
    optionIds: {
      futures: idMap(futureItems),
      values: idMap(valueItems),
      actions: idMap(actionItems),
      firstSteps: idMap(firstStepItems)
    }
  };
})();
