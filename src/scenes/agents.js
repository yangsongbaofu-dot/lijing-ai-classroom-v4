const roles = {
  planning: {
    name: '规划',
    task: '拆分目标',
    index: '01',
    detail: '把招募稿拆成两项独立工作。先查活动约束，再合并资料和稿件。',
    evidence: '交付物为一份供负责人审核的招募稿。',
  },
  research: {
    name: '研究',
    task: '查活动事实',
    index: '02A',
    detail: '读取活动简表，标出已确认事项与缺失信息。',
    evidence: '教案资料 · 周六 14:00–15:30 · 40 名居民 · 场地待确认',
  },
  creation: {
    name: '创作',
    task: '起草招募稿',
    index: '02B',
    detail: '按写作规则起草招募稿，待研究结果返回后再处理事实反馈。',
    evidence: '写作规则 · 交代时间、维修范围和名额 · 待确认信息保留原样',
  },
  review: {
    name: '审核',
    task: '逐项对照',
    index: '03',
    detail: '把稿件逐句对照资料，记录差异。过查的草稿交活动负责人决定。',
    evidence: '审核规则 · 时间、场地、维修范围、隐私',
  },
};

const baselineDraft = '共享修理日招募\n周六 14:00–15:30，欢迎 40 名居民带上衣物或小型非电器，和志愿者一起修理。场地待确认。活动不采集个人联系方式。';
const faultyDraft = baselineDraft.replace('场地待确认', '活动在社区活动室举行');
const reviewRules = [
  ['周六 14:00–15:30', '时间需与活动简表一致。'],
  ['40 名居民', '名额需与活动简表一致。'],
  ['衣物或小型非电器', '维修范围需限于衣物和小型非电器。'],
  ['不采集个人联系方式', '稿件需保留个人联系方式的保护要求。'],
];
const stateNames = {
  waiting: '待依赖', ready: '可开始', running: '执行中', done: '完成',
  failed: '核验未通过', retrying: '重试中', blocked: '退回',
};

export function createAgentRun(injectFault = true) {
  return {
    injectFault,
    phase: 0,
    status: 'idle',
    attempts: 1,
    nodes: { planning: 'ready', research: 'waiting', creation: 'waiting', review: 'waiting' },
    events: [],
    draft: '',
    finding: '',
  };
}

function record(run, message) {
  run.events.push(message);
}

function handOff(run) {
  run.nodes.review = 'done';
  run.status = 'awaiting-approval';
  run.finding = '稿件已逐项对照资料。发布决定交给活动负责人。';
  record(run, '规则审核通过，等待负责人决定');
}

function auditDraft(draft) {
  if (!draft.includes('场地待确认') || draft.includes('社区活动室')) {
    return draft.includes('社区活动室')
      ? '初稿写了「社区活动室」，活动简表只记录了「场地待确认」。'
      : '活动简表只记录了「场地待确认」，稿件需保留这一项。';
  }
  return reviewRules.find(([expected]) => !draft.includes(expected))?.[1] ?? '';
}

function finishReview(run) {
  const issue = auditDraft(run.draft);
  if (!issue) {
    handOff(run);
    return;
  }
  run.nodes.review = 'failed';
  run.finding = issue;
  if (run.attempts === 1) {
    record(run, '存在内容差异，审核退回初稿');
    return;
  }
  run.status = 'returned';
  record(run, '重试已用完，等待人工复核');
}

export function advanceAgentRun(run) {
  if (!['idle', 'running'].includes(run.status)) return false;
  run.status = 'running';
  run.phase += 1;
  switch (run.phase) {
    case 1:
      run.nodes.planning = 'running';
      record(run, '规划拆分任务，指定资料和写作规则');
      break;
    case 2:
      run.nodes.planning = 'done';
      run.nodes.research = 'running';
      run.nodes.creation = 'running';
      record(run, '规划完成，研究和创作同时开始');
      break;
    case 3:
      run.nodes.creation = 'done';
      run.draft = run.injectFault ? faultyDraft : baselineDraft;
      record(run, '初稿已出，审核继续等待研究结果');
      break;
    case 4:
      run.nodes.research = 'done';
      run.nodes.review = 'running';
      record(run, '资料和初稿齐备，审核逐项核对');
      break;
    case 5:
      finishReview(run);
      break;
    case 6:
      run.attempts += 1;
      run.nodes.creation = 'retrying';
      run.nodes.review = 'waiting';
      record(run, '创作重试一次，使用研究结果校正场地');
      break;
    case 7:
      run.draft = baselineDraft;
      run.nodes.creation = 'done';
      run.nodes.review = 'running';
      run.finding = '第二稿已将场地改为「场地待确认」，正在复核。';
      record(run, '第二稿已出，审核复核场地与其他约束');
      break;
    case 8:
      finishReview(run);
      break;
  }
  return true;
}

export function decideAgentRun(run, approved) {
  if (run.status !== 'awaiting-approval') return false;
  run.status = approved ? 'accepted' : 'returned';
  run.finding = approved
    ? '已批准模拟稿件。课堂演练到此结束。'
    : '负责人要求再次核对场地信息。复核后仍需负责人决定。';
  record(run, approved ? '负责人批准模拟稿，流程结束' : '负责人退回，要求重新核对场地信息');
  return true;
}

export function reviseAgentRun(run) {
  if (run.status !== 'returned') return false;
  run.nodes.review = 'running';
  run.status = 'running';
  run.phase = 7;
  record(run, '按负责人要求重新比对场地信息');
  return true;
}

function roleMarkup(id) {
  const role = roles[id];
  return [
    '<button type="button" class="agents-node" aria-pressed="false" data-agent-node="', id, '">',
    '<span class="agents-node-top"><span class="agents-role-index">', role.index, '</span>',
    '<span class="agents-node-title">', role.name, '</span></span>',
    '<span class="agents-node-task">', role.task, '</span>',
    '<span class="agents-node-status"><i></i><span></span></span></button>',
  ].join('');
}

export function mountAgents(root) {
  const controller = new AbortController();
  const markup = [
    '<section class="agents" aria-label="多角色协作演练">',
    '<div class="agents-console">',
    '<div class="agents-board">',
    '<div class="agents-board-head"><div><div class="agents-sim"><i></i> 模拟执行 · 本地规则</div>',
    '<h3>一份稿件，四个角色</h3></div>',
    '<label class="agents-fault"><input type="checkbox" checked><span>演示场地写错</span></label></div>',
    '<div class="agents-map" aria-label="任务关系图">',
    '<div class="agents-lane-name"><span>分配</span><span>可并行</span><span>汇合</span></div>',
    '<div class="agents-network"><div class="agents-wires" aria-hidden="true">',
    '<div class="agents-wire agents-split agents-split-main"></div>',
    '<div class="agents-wire agents-split agents-split-top"></div>',
    '<div class="agents-wire agents-split agents-split-bottom"></div>',
    '<div class="agents-wire agents-join agents-join-top"></div>',
    '<div class="agents-wire agents-join agents-join-bottom"></div>',
    '<div class="agents-wire agents-join agents-join-main"></div>',
    '<div class="agents-wire agents-wire-retry"><span>退回修正</span></div></div>',
    roleMarkup('planning'), roleMarkup('research'), roleMarkup('creation'), roleMarkup('review'),
    '</div></div>',
    '<div class="agents-board-controls">',
    '<button class="agents-start" type="button">运行演练</button>',
    '<button class="agents-step" type="button">单步推进</button>',
    '<button class="agents-reset" type="button">重置</button>',
    '<span class="agents-version">初稿 · 第 1 次</span></div></div>',
    '<aside class="agents-dock" aria-label="活动审核台">',
    '<div class="agents-dock-head"><span>活动审核台</span><span class="agents-handoff"><i></i><span></span></span></div>',
    '<div class="agents-inspector" role="status" aria-live="polite"></div>',
    '<div class="agents-document">',
    '<div class="agents-tabs" role="group" aria-label="审核材料">',
    '<button data-agent-tab="evidence" aria-pressed="true" type="button">角色依据</button>',
    '<button data-agent-tab="draft" aria-pressed="false" type="button">招募草稿</button></div>',
    '<div class="agents-document-content"></div></div>',
    '<div class="agents-decisions">',
    '<button type="button" class="agents-approve" disabled>批准演练稿</button>',
    '<button type="button" class="agents-return" disabled>退回复核</button>',
    '<button type="button" class="agents-recheck" hidden>复核退回稿</button>',
    '</div></aside></div>',
    '<div class="agents-trail"><span>执行记录</span><p></p></div>',
    '</section>',
  ];
  root.innerHTML = markup.join('');
  const view = root.querySelector('.agents');
  const first = (selector) => view.querySelector(selector);
  const nodeElements = Array.from(view.querySelectorAll('[data-agent-node]'));
  const tabElements = Array.from(view.querySelectorAll('[data-agent-tab]'));
  const start = first('.agents-start');
  const step = first('.agents-step');
  const reset = first('.agents-reset');
  const approval = first('.agents-approve');
  const returnButton = first('.agents-return');
  const recheck = first('.agents-recheck');
  const faultSetting = first('.agents-fault input');
  const inspector = first('.agents-inspector');
  const material = first('.agents-document-content');
  let run = createAgentRun();
  let selection = 'planning';
  let tab = 'evidence';
  let timer = 0;
  let autoplay = false;

  function renderMaterial() {
    const role = roles[selection];

    tabElements.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.agentTab === tab));
    });

    if (tab === 'draft') {
      if (!run.draft) {
        material.innerHTML = '<p>创作完成后，草稿会出现在这里。</p>';
        return;
      }
      const [title, body] = run.draft.split('\n');
      material.innerHTML = '<strong></strong><p></p>';
      material.querySelector('strong').textContent = title;
      const paragraph = material.querySelector('p');
      const phrase = body.includes('社区活动室') ? '社区活动室' : '场地待确认';
      const index = body.indexOf(phrase);
      if (index === -1) {
        paragraph.textContent = body;
      } else {
        const marker = material.ownerDocument.createElement('mark');
        marker.dataset.verified = String(phrase === '场地待确认');
        marker.textContent = phrase;
        paragraph.append(body.slice(0, index), marker, body.slice(index + phrase.length));
      }
      return;
    }

    material.innerHTML = '<strong></strong><p></p>';
    material.querySelector('strong').textContent = role.name + ' · ' + role.task;
    material.querySelector('p').textContent = role.evidence;
  }

  function render() {
    view.dataset.agentState = run.status;
    view.dataset.agentPhase = run.phase;
    view.dataset.agentRetry = String(run.attempts > 1);
    nodeElements.forEach((button) => {
      const node = button.dataset.agentNode;
      const state = run.nodes[node];
      button.dataset.state = state;
      button.setAttribute('aria-pressed', String(node === selection));
      button.querySelector('.agents-node-status span').textContent = stateNames[state];
    });
    const statusLabel = {
      idle: '等待启动',
      running: '演练进行中',
      'awaiting-approval': '等待人工审批',
      accepted: '人工已批准',
      returned: '人工已退回',
    };
    first('.agents-handoff span').textContent = statusLabel[run.status];
    const message = run.finding || roles[selection].detail;
    if (inspector.textContent !== message) inspector.textContent = message;
    first('.agents-version').textContent = '稿件生成次数 · ' + (run.draft ? run.attempts : '0');
    first('.agents-trail p').textContent = run.events.slice(-2).join(' → ') || '规划开始后，事件按发生顺序记录在这里。';
    start.textContent = autoplay ? '暂停演练' : (run.status === 'idle' ? '运行演练' : '继续演练');
    const canAdvance = ['idle', 'running'].includes(run.status);
    start.disabled = !canAdvance;
    step.disabled = !canAdvance;
    reset.disabled = run.status === 'idle';
    faultSetting.disabled = run.status !== 'idle';
    const canDecide = run.status === 'awaiting-approval';
    approval.disabled = !canDecide;
    returnButton.disabled = !canDecide;
    recheck.hidden = run.status !== 'returned';
    renderMaterial();
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    autoplay = false;
  }

  function advance() {
    if (!advanceAgentRun(run)) return;
    if (run.phase === 2) selection = 'research';
    if (run.phase === 3) {
      selection = 'creation';
      tab = 'draft';
    }
    if (run.phase === 4) selection = 'review';
    if (run.phase === 6) selection = 'creation';
    if (run.phase >= 7) selection = 'review';
    if (run.status === 'awaiting-approval') {
      tab = 'draft';
      stop();
    }
    render();
  }

  function schedule() {
    if (!autoplay) return;
    const delay = { 2: 1750, 3: 1650, 5: 2400, 6: 1600 }[run.phase] ?? 1250;
    timer = setTimeout(() => {
      advance();
      schedule();
    }, delay);
  }

  view.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.agentNode) {
      selection = button.dataset.agentNode;
      tab = 'evidence';
      render();
      return;
    }
    if (button.dataset.agentTab) {
      tab = button.dataset.agentTab;
      renderMaterial();
      return;
    }
    if (button === start) {
      if (autoplay) {
        stop();
        render();
      } else {
        autoplay = true;
        advance();
        schedule();
      }
      return;
    }
    if (button === step) {
      stop();
      advance();
      return;
    }
    if (button === reset) {
      stop();
      run = createAgentRun(faultSetting.checked);
      selection = 'planning';
      tab = 'evidence';
    }
    if (button === approval || button === returnButton) {
      decideAgentRun(run, button === approval);
    }
    if (button === recheck) reviseAgentRun(run);
    render();
  }, { signal: controller.signal });
  faultSetting.addEventListener('change', () => {
    run = createAgentRun(faultSetting.checked);
    render();
  }, { signal: controller.signal });

  render();
  return () => {
    stop();
    controller.abort();
    view.remove();
  };
}

