(() => {
  'use strict';

  const labels = items => items.map(item => item.label);
  const idMap = items => Object.fromEntries(items.map(item => [item.label, item.id]));

  // 採点対象の選択肢は、表示順や文言ではなく安定IDで管理する。
  const futureItems = [
    { id: 'future_maintain', label: '今の良い状態を維持したい' },
    { id: 'future_stabilize', label: '不安定な状態を改善し、安定させたい' },
    { id: 'future_strengthen', label: 'ムレの能力を高め、もっと強くしたい' },
    { id: 'future_expand', label: '規模や活動範囲を拡大したい' },
    { id: 'future_transform', label: 'ムレのあり方そのものを変えたい' },
    { id: 'future_optimize', label: '役割や規模を縮小・適正化したい' },
    { id: 'future_integrate', label: '他のムレと統合したい' },
    { id: 'future_complete', label: '今のムレの役割を終わらせたい' }
  ];

  const valueItems = [
    { id: 'value_direction', label: '進む方向・目指す未来' },
    { id: 'value_results', label: '収益・業績・成果' },
    { id: 'value_evidence', label: '判断や意思決定の根拠' },
    { id: 'value_plan_certainty', label: '計画の確実性' },
    { id: 'value_resources', label: '活動に必要な設備や資源' },
    { id: 'value_work_environment', label: '円滑に活動できる職場環境' },
    { id: 'value_atmosphere', label: 'ムレの雰囲気' },
    { id: 'value_stability', label: '雇用・生活の安定' },
    { id: 'value_health', label: '心身の健康' },
    { id: 'value_cooperation', label: '仲間同士の協力' },
    { id: 'value_growth', label: '一人ひとりの成長' },
    { id: 'value_expertise', label: '知識・技術・専門性' },
    { id: 'value_systems', label: '仕組み・ルール・効率' },
    { id: 'value_possibility', label: '新しい可能性' },
    { id: 'value_change_response', label: '環境変化への対応' },
    { id: 'value_external_relations', label: 'ムレの外部との関係' }
  ];

  const actionItems = [
    { id: 'action_direction', label: 'ムレが進むべき方向を示す' },
    { id: 'action_propose', label: '新しい可能性を見つけ、提案する' },
    { id: 'action_create', label: '今までにないものを生み出す' },
    { id: 'action_model', label: '自ら行動して見本を示す' },
    { id: 'action_challenge', label: '新しいことに挑戦する' },
    { id: 'action_evidence', label: '判断に必要な情報や根拠を集める' },
    { id: 'action_plan_risk', label: 'リスクを整理し、実行計画を立てる' },
    { id: 'action_rules', label: '仕組みやルールをつくる' },
    { id: 'action_improve_system', label: '今ある仕組みを守り、改善する' },
    { id: 'action_teach', label: '知識や技術を伝える' },
    { id: 'action_listen', label: '一人ひとりの話を聴く' },
    { id: 'action_support_challenge', label: '仲間の挑戦を支える' },
    { id: 'action_resources', label: '活動に必要な道具や設備、資源を整える' },
    { id: 'action_environment', label: 'メンバーが円滑に活動できる環境を整備する' },
    { id: 'action_connect', label: '人と人をつなぐ' },
    { id: 'action_coordinate', label: '関係者の意見や利害を調整する' },
    { id: 'action_remove_obstacles', label: 'ムレの活動を妨げている障害を取り除く' },
    { id: 'action_bring_resources', label: 'ムレの外から知識や資源を持ち帰る' }
  ];

  const conflictDefs = [
    {
      id: 'conflict_group_scope',
      title: '今のムレと上位のムレ',
      text: 'あなたのムレには、非常に優秀なメンバーがいます。別のムレから異動の相談がありました。異動すると今のムレの成果は一時的に下がりますが、上位のムレ全体の成果は高まる可能性があります。本人も異動に関心を持っています。',
      choices: [
        { id: 'keep_member', label: '今のムレに残ってもらいたい' },
        { id: 'support_transfer', label: '他のムレへの異動を後押ししたい' },
        { id: 'prepare_transition', label: '両方のムレに必要な役割と引き継ぎ体制を整えたい' },
        { id: 'ask_member', label: '本人の意思を確認してから考えたい' }
      ]
    },
    {
      id: 'conflict_results_health',
      title: '成果と心身の健康',
      text: 'ムレの目標達成まで、あと少しです。しかし、メンバーには疲労が見え始めています。今のペースなら達成できる可能性がありますが、負担も大きくなります。',
      choices: [
        { id: 'focus_short_term', label: '短期間だけ集中して目標を達成したい' },
        { id: 'reduce_workload', label: '活動量を減らし、メンバーの健康を守りたい' },
        { id: 'redesign_environment', label: '業務負荷や作業環境を見直し、両立を目指したい' },
        { id: 'discuss_policy', label: 'メンバーと話し合って方針を決めたい' }
      ]
    },
    {
      id: 'conflict_stability_challenge',
      title: '安定と挑戦',
      text: '現在のムレは安定した成果を出しています。新しい方法に挑戦すれば、さらに大きな成果を得られる可能性があります。ただし、成功の保証はありません。',
      choices: [
        { id: 'keep_method', label: '現在の方法を維持したい' },
        { id: 'challenge_method', label: '新しい方法に積極的に挑戦したい' },
        { id: 'pilot_with_evidence', label: '実行条件やリスクを整理し、小さく試して判断したい' },
        { id: 'prepare_for_trial', label: '試行に必要な環境や資源を整えてから挑戦したい' }
      ]
    },
    {
      id: 'conflict_short_long',
      title: '短期の成果と長期の発展',
      text: '今期の目標を確実に達成するには、将来に向けた育成や研究の時間を減らす必要があります。未来への投資を続けると、今期の成果は届かないかもしれません。',
      choices: [
        { id: 'secure_current_results', label: 'まず今期の成果を確実にする' },
        { id: 'prioritize_future', label: '将来への投資を優先する' },
        { id: 'reallocate_resources', label: '必要な資源配分と業務環境を組み替える' },
        { id: 'reprioritize_with_evidence', label: '根拠を整理し、関係者と優先順位を決め直す' }
      ]
    },
    {
      id: 'conflict_rules_possibility',
      title: 'ルールと新しい可能性',
      text: '現場から、今のルールでは実現できない新しい提案が出ました。可能性はありますが、例外を認めると公平性や安全性に影響するかもしれません。',
      choices: [
        { id: 'keep_rule', label: '今のルールを守る' },
        { id: 'advance_exception', label: '例外として提案を進める' },
        { id: 'plan_safe_trial', label: 'リスクと必要条件を整理し、安全に試せる実行計画をつくる' },
        { id: 'prepare_safe_environment', label: '運用に必要な環境を整え、段階的に試す' }
      ]
    },
    {
      id: 'conflict_self_members',
      title: '自分の意思とメンバーの意思',
      text: 'あなたには進みたい方向がありますが、メンバーの多くは別の方向を望んでいます。どちらにも、ムレを良くしたいという理由があります。',
      choices: [
        { id: 'show_own_direction', label: '自分が正しいと思う方向を示す' },
        { id: 'follow_members', label: 'メンバーが望む方向を選ぶ' },
        { id: 'prepare_combined_path', label: '両方を生かせる進め方と環境を整える' },
        { id: 'listen_reasons', label: '互いの理由を聴いてから決める' }
      ]
    }
  ];

  const firstStepItems = [
    { id: 'first_listen', label: 'メンバーが今後やりたいことを聴く' },
    { id: 'first_organize_issue', label: 'ムレの課題を一つ整理する' },
    { id: 'first_gather_evidence', label: 'ムレの課題について、判断に必要な情報を集める' },
    { id: 'first_propose', label: '新しい取り組みを一つ提案する' },
    { id: 'first_share', label: '自分の知識や経験を仲間に共有する' },
    { id: 'first_support_challenge', label: 'メンバーが挑戦できる機会をつくる' },
    { id: 'first_prepare_resource', label: 'ムレの活動に必要な環境や資源を一つ整える' },
    { id: 'first_explore_cooperation', label: '他のムレとの協力の可能性を探る' }
  ];

  const conflicts = conflictDefs.map(({ choices, ...item }) => ({
    ...item,
    options: labels(choices),
    optionIds: idMap(choices)
  }));

  window.LS_DATA = {
    schemaVersion: 6,
    steps: [
      { no: 1, title: 'ムレを選ぶ', color: 'orange', lead: 'まずは、あなたが働きかけたい「ムレ」を見つめます。' },
      { no: 2, title: '未来を選ぶ', color: 'sky', lead: 'できるかどうかではなく、どうしたいかを選びます。' },
      { no: 3, title: '価値を選ぶ', color: 'pink', lead: 'どれも大切。その中で、今の優先順位を見つけます。' },
      { no: 4, title: '行動を選ぶ', color: 'orange', lead: '役職や能力を脇に置き、したい働きかけを選びます。' },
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
