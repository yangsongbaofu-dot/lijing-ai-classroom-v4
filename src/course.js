import './course.css';

export const sections = [
  {label: 'AI 工具选择', time: '10 分钟'},
  {label: '提示词实战', time: '15 分钟'},
  {label: 'Skill 与 Agent', time: '15 分钟'},
  {label: '总结与互动', time: '5 分钟'}
];

export const pages = [
  {id: 'brief', title: '共享修理日', section: 0, time: '00–03 分钟', type: 'hero', draw: opening},
  {id: 'choose', title: '先分清要做什么', section: 0, time: '03–06 分钟', type: 'choose', draw: choose},
  {id: 'universe', title: 'AI 数字宇宙', section: 0, time: '06–10 分钟', scene: 'universe', take: '切换任务，观察模型、资料工具与人工核验如何接力。'},
  {id: 'prompt-basics', title: '把请求写成工作说明', section: 1, time: '10–14 分钟', type: 'prompt-basics', draw: promptBasics},
  {id: 'prompt', title: '提示词编译实验室', section: 1, time: '14–20 分钟', scene: 'prompt', take: '先拆解一句请求，再补齐信息并检查两个版本。'},
  {id: 'factcheck', title: '这份招募稿，能发吗？', section: 1, time: '20–25 分钟', type: 'factcheck', draw: factcheck},
  {id: 'skill', title: '把一次做对的流程留下来', section: 2, time: '25–30 分钟', type: 'skill', draw: skill},
  {id: 'agents', title: 'Multi-Agent 指挥中心', section: 2, time: '30–38 分钟', scene: 'agents', take: '单步追踪四个角色，查看初稿如何退回、修正并交给人审批。'},
  {id: 'release', title: '通过审核，就能发布吗？', section: 2, time: '38–40 分钟', type: 'release', draw: release},
  {id: 'recap', title: '把这套方法带回社区', section: 3, time: '40–45 分钟', type: 'recap', draw: recap}
];

const facts = [
  ['周六 14:00–15:30', '活动时段'],
  ['40 名居民 · 4 名志愿者', '参与规模'],
  ['¥800', '活动预算'],
  ['待确认', '活动场地']
];
const factRows = () => facts.map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
const title = (text) => `<h1 id="slide-title" tabindex="-1">${text}</h1>`;
const heading = (kicker, name, description = '') => `<header class="lesson-heading"><p class="overline">${kicker}</p>${title(name)}${description ? `<p class="lesson-intro">${description}</p>` : ''}</header>`;

function opening(root, entry, icon) {
  root.innerHTML = `<div class="hero-layout">
    <div class="hero-main"><p class="overline">丽景社区 · 公益活动策划演练</p>
      ${title(entry.title)}<p class="hero-sub">用 AI 策划一场<br>居民能参加的活动。</p>
      <p class="hero-question">今天的交付物是一份招募稿。<br>从选工具开始，做到敢交给负责人审核。</p>
      <button type="button" class="lesson-button lesson-button--primary" data-action="next">开始实战${icon('next')}</button>
    </div>
    <div class="event-sheet"><div class="event-sheet__top"><span>活动资料单</span><span>课堂案例</span></div>
      <div class="event-sheet__title"><span class="event-glyph" aria-hidden="true">✳</span><h2>共享修理日</h2></div>
      <dl>${factRows()}</dl>
      <div class="event-sheet__limits">只接衣物与小型非电器<span>·</span>不采集个人联系方式</div>
    </div>
    </div><div class="hero-agenda">${sections.map((section) => `<div><strong>${section.label}</strong><span>${section.time}</span></div>`).join('')}</div>`;
}

function choose(root, entry) {
  const jobs = [
    ['把已知内容写成招募稿', '语言模型', '把给定事实改写成居民能看懂的文字。', '核对事实、语气与篇幅'],
    ['查活动室这周能不能用', '公开来源 + 人工确认', '公开通知提供线索，活动负责人确认可用性。', '能给出来源、日期与确认人'],
    ['安排 4 名志愿者轮班', '表格', '用行列看清时段、任务及各岗位的覆盖。', '每段有人、同一人无重叠']
  ];
  root.innerHTML = heading('01 / AI 工具选择', entry.title, '同一场活动里，写稿、核实和排班需要不同的工具。') +
    `<div class="decision-ledger">${jobs.map(([job, tool, reason, standard], i) => `<article><span class="ledger-num">0${i+1}</span><h2>${job}</h2><div><strong>${tool}</strong><p>${reason}</p></div><span class="ledger-check">${standard}</span></article>`).join('')}</div>
    <p class="lesson-note">课堂判断 · 如果场地尚未核实，招募稿里的场地该怎么写？</p>`;
}

function promptBasics(root, entry) {
  const parts = [
    ['任务', '起草共享修理日招募通知'], ['对象', '第一次看到活动消息的居民'],
    ['事实', '时间、人数和范围来自资料单'], ['边界', '场地待确认，保留原文'],
    ['输出', '标题、120 字内正文、待确认事项'], ['验收', '逐项对照资料，标出无法核实的信息']
  ];
  root.innerHTML = heading('02 / 提示词实战', entry.title, '提示词就是给 AI 的工作说明。交代清楚，别人才能复查它有没有照做。') +
    `<div class="prompt-lesson"><div class="weak-prompt"><span>起始请求</span><blockquote>“帮我写个<br>活动通知。”</blockquote><p>问题留给了模型：写给谁？有哪些事实？可以自行补场地吗？</p></div><ol class="prompt-parts">${parts.map(([label, desc]) => `<li><strong>${label}</strong><span>${desc}</span></li>`).join('')}</ol></div>
    <p class="lesson-note">练习 · 写出一句能阻止 AI 自行补地址的要求。</p>`;
}

function factcheck(root, entry) {
  const statements = [
    ['活动地点在社区活动室', '场地尚未确认，改为「场地待确认」。', true],
    ['欢迎带小家电来维修', '服务范围仅含衣物与小型非电器。', true],
    ['报名时提交手机号', '活动不采集个人联系方式，删除该要求。', true],
    ['周六 14:00–15:30，面向 40 名居民', '时段和人数均与活动资料单一致，这句话可以保留。', false],
  ];
  root.innerHTML = heading('02 / 提示词实战', entry.title, '对照资料单，点出需要修改的话。') +
    `<div class="proof-layout"><section class="proof-paper" aria-labelledby="proof-title"><div class="sheet-tag">模拟初稿 / 待复核</div><h2 id="proof-title">共享修理日招募</h2>
    <div class="proof-choices">${[3, 0, 1, 2].map((i) => `<button type="button" data-choice="${i}">${statements[i][0]}</button>`).join('')}</div></section>
    <aside class="proof-rail"><h2>对照活动资料单</h2><ul><li>周六 14:00–15:30，40 名居民</li><li>场地待确认</li><li>只接衣物与小型非电器</li><li>不采集个人联系方式</li></ul><p class="feedback" role="status">0/3 · 请选择一处有问题的话。</p></aside></div>`;
  const picked = new Set();
  root.querySelectorAll('[data-choice]').forEach((button) => button.addEventListener('click', () => {
    const id = Number(button.dataset.choice);
    const [, correction, needsRevision] = statements[id];
    if (needsRevision) picked.add(id);
    button.dataset.result = needsRevision ? 'revise' : 'keep';
    if (!button.querySelector('small')) {
      const hint = document.createElement('small');
      hint.textContent = correction;
      button.append(hint);
    }
    root.querySelector('[role="status"]').textContent = picked.size + '/3 · ' + (picked.size === 3 && needsRevision ? '三处风险都找到了。交稿前再核对完整正文的篇幅。' : correction);
  }));
}

function skill(root, entry) {
  const steps = [['输入', '活动资料、目标读者、输出字数'], ['步骤', '抽取事实 → 起草 → 标出未知项'], ['检查', '缺场地时保留「待确认」，核对服务范围与隐私'], ['交付', '标题、招募正文、待确认事项']];
  root.innerHTML = heading('03 / Skill 与 Agent', entry.title, '把固定做法封装成可重复使用的作业说明，这里称作 Skill。每次只换活动资料。') +
    `<div class="skill-layout"><section class="skill-protocol"><h2>招募稿核查 Skill</h2><dl>${steps.map(([label, text]) => `<div><dt>${label}</dt><dd>${text}</dd></div>`).join('')}</dl></section>
    <section class="skill-run"><h2>本地规则练习</h2><div class="skill-fields"><label class="skill-input">资料单的场地 <input maxlength="80" value="场地待确认" data-skill-source></label><label class="skill-input">稿件里的场地 <input maxlength="80" value="场地待确认" data-skill-draft></label></div>
    <div class="lesson-actions"><button type="button" class="lesson-button lesson-button--primary" data-skill="sample">代入本次活动</button><button type="button" class="lesson-button" data-skill="reject">跑一次反例</button><button type="button" class="lesson-button" data-skill="check">检查当前输入</button></div>
    <output>资料来源 · 活动资料单。课堂练习只检查场地字段。</output></section></div><p class="lesson-note">验收 · 输入换一场活动，仍能用同一套规则拦住没有依据的地址。</p>`;
  const output = root.querySelector('output');
  const source = root.querySelector('[data-skill-source]');
  const draft = root.querySelector('[data-skill-draft]');
  root.querySelectorAll('[data-skill]').forEach((button) => button.addEventListener('click', () => {
    const activity = {venue: '场地待确认'};
    if (button.dataset.skill === 'sample') source.value = draft.value = activity.venue;
    if (button.dataset.skill === 'reject') {
      source.value = activity.venue;
      draft.value = '社区活动室';
    }
    const candidate = draft.value.trim();
    const expected = source.value.trim();
    const verified = expected && candidate === expected;
    output.dataset.result = verified ? 'pass' : 'hold';
    output.textContent = verified ? '通过场地检查 · 「' + candidate + '」与资料单一致，仍需人工核验整份稿件。'
      : expected ? '拦截不一致 · 请把稿件里的场地改为「' + expected + '」。' : '拦截缺少依据 · 请填写资料单字段。如果尚未确认，写「场地待确认」。';
  }));
}

function release(root, entry) {
  root.innerHTML = heading('03 / Skill 与 Agent', entry.title, '规则查过稿件，负责人还要决定它是否可以对外发布。') +
    `<div class="release-layout"><article class="release-proof"><div class="sheet-tag">复核后的招募稿</div><h2>共享修理日招募</h2><p>周六 14:00–15:30，欢迎 40 名居民带上衣物或小型非电器，和志愿者一起修理。</p><mark>活动场地待确认。</mark><p>活动不采集个人联系方式。</p></article>
    <section class="release-decision"><span class="release-tag">等待负责人</span><h2>场地还没落实。</h2><p>本课堂约定，正式招募需给出居民可到达的地点。</p><div class="lesson-actions"><button type="button" class="lesson-button" data-release="send">直接发布</button><button type="button" class="lesson-button lesson-button--primary" data-release="hold">批准文案，暂缓发布</button></div><p class="feedback" role="status">请选择发布决定。</p></section></div>`;
  root.querySelectorAll('[data-release]').forEach((button) => button.addEventListener('click', () => {
    root.querySelector('[role="status"]').textContent = button.dataset.release === 'send'
      ? '暂缓。先向负责方确认场地、可用时段和到场方式。'
      : '通过文案审核。待场地方确认地点与时段，手工更新稿件后再复核发布。';
  }));
}

function recap(root, entry) {
  root.innerHTML = heading('04 / 总结与互动', entry.title, '用共享修理日回顾。请为自己的下一项社区任务填出这三步。') +
    `<ol class="recap-list"><li><span>01</span><strong>先选工具</strong><p>写文案、核事实、算排班各交给谁？</p></li><li><span>02</span><strong>写清要求</strong><p>提供哪些资料？有哪些硬要求？成品长什么样？</p></li><li><span>03</span><strong>留出审核</strong><p>哪些可以并行？谁查证？谁决定发布？</p></li></ol>
    <div class="exit-ticket"><strong>离场练习 · 60 秒</strong><p>用一句话交代你的任务、事实来源和最终确认人。</p></div>`;
}
