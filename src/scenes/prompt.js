
import './prompt.css';

const weakDraft = '帮我写一段社区活动招募文案。';
const caseDraft = [
  '【任务】起草「丽景社区共享修理日」的居民招募通知。',
  '【对象】面向社区居民，用简短、友好的中文。',
  '【事实】周六14:00–15:30，限40名居民，4名志愿者，预算800元，场地待确认。',
  '【边界】只接衣物与小型非电器。不采集个人联系方式。待确认信息照原样保留，不编造地址。',
  '【输出】先写标题，再写120字以内的正文，最后单列待确认事项。',
  '【验收】逐项核对活动事实、服务范围与隐私要求。遇到材料缺失，标注「待确认」。',
].join('\n');

const fields = [
  { id: 'task', label: '交付任务', tag: '任务', sample: '写一则招募通知', cue: /(?:写|起草|生成|拟定|用来).{0,32}(?:通知|文案|招募|清单|方案)/ },
  { id: 'audience', label: '目标读者', tag: '对象', sample: '面向社区居民，用简短的中文', cue: /(?:面向|读者是|给|对象是)[^。；！？\n]{0,16}(?:居民|志愿者|家长)/ },
  { id: 'facts', label: '活动事实', tag: '事实', sample: '写下时间、人数与已确认的现场信息', cue: /14\s*[:：]\s*00|40\s*(?:名|位)居民|预算\s*800|场地待确认/ },
  { id: 'limits', label: '硬性边界', tag: '边界', sample: '写下服务范围，以及不能收集的信息', cue: /小型非电器|不(?:得|要)?\s*(?:收集|采集)|不(?:得|要)?\s*编造/ },
  { id: 'format', label: '输出格式', tag: '输出', sample: '标题、正文与待确认事项', cue: /(?:标题|正文|单列|分条|表格|\d+\s*字以内)/ },
  { id: 'verify', label: '验收动作', tag: '验收', sample: '逐项核对事实，标出缺失的信息', cue: /(?:逐项核对|检查是否|验收时|复核)/ },
];

function structureOf(draft) {
  const segments = draft.split(/[\n。！？!?；;]+/).map(line => line.trim()).filter(Boolean);
  return fields.map(field => {
    const explicitlyLabeled = draft.split('\n').filter(line => line.trimStart().startsWith('【' + field.tag + '】'));
    const labeledValue = explicitlyLabeled.map(line => line.trimStart().slice(field.tag.length + 2).trim()).join(' ').trim();
    if (labeledValue) {
      return { ...field, value: labeledValue, pending: /^\s*[（(]\s*待填写/.test(labeledValue), implicit: false };
    }
    if (explicitlyLabeled.length) return { ...field, value: '', pending: true, implicit: false };
    const inferred = segments.filter(line => !line.startsWith('【') && field.cue.test(line)).join('。');
    return { ...field, value: inferred, pending: !inferred, implicit: Boolean(inferred) };
  });
}

function checksFor(draft) {
  const structure = structureOf(draft);
  const valueFor = id => {
    const field = structure.find(item => item.id === id);
    return field.pending ? '' : field.value;
  };
  const task = valueFor('task');
  const audience = valueFor('audience');
  const facts = valueFor('facts');
  const limits = valueFor('limits');
  const format = valueFor('format');
  const verify = valueFor('verify');
  const normalizedFacts = facts.normalize('NFKC');
  const factCriteria = [
    ['周六', /周六|星期六/],
    ['14:00–15:30', /(?<![\d.])14\s*:\s*00\s*(?:[–—\-~]|到|至)\s*15\s*:\s*30(?!\d)/],
    ['40名居民', /(?<![\d.])40\s*(?:名|位|个)?\s*居民/],
    ['4名志愿者', /(?<![\d.])4\s*(?:名|位|个)?\s*志愿者/],
    ['800元', /(?<![\d.,])800\s*元/],
    ['场地待确认', /场地\s*(?:[：:]\s*)?(?:仍)?待确认/],
  ];
  const missingFacts = factCriteria.filter(([, pattern]) => !pattern.test(normalizedFacts)).map(([name]) => name);
  const scopedLimit = /(?:只|仅)(?:能|可)?(?:接收?|受理|维修|修理|处理)[^。；，！？\n]{0,24}(?:衣物.{0,12}小型非电器|小型非电器.{0,12}衣物)/;
  const privacyRule = /(?:不(?:得|要)?|禁止)\s*(?:采集|收集)(?:个人)?(?:联系(?:方式|信息)|电话|手机号)/;
  const privacyConflict = draft.split(/[。；，！？\n]/).some(part =>
    /(?:采集|收集|填写|登记)[^。；，！？\n]{0,12}(?:联系(?:方式|信息)|电话|手机号)/.test(part) &&
    !/(?:不(?:得|要|用)?|禁止|无需|无须|避免|勿)\s*(?:采集|收集|填写|登记)/.test(part)
  );
  return [
    [/写|起草|拟定|生成/.test(task) && /招募/.test(task) && /居民/.test(audience), '任务与对象', '招募通知面向社区居民', '写明要交的成品和读者'],
    [missingFacts.length === 0, '活动事实', '找到课堂材料中的六项事实', '补写 ' + missingFacts.join('、')],
    [scopedLimit.test(limits), '服务范围', '检测到只接衣物与小型非电器', '明确只接衣物与小型非电器'],
    [privacyRule.test(limits) && !privacyConflict, '隐私边界', '发现限制采集的用语', privacyConflict ? '发现要求采集联系方式的指令' : '明确禁止采集个人联系方式'],
    [/标题/.test(format) && /正文/.test(format) && /待确认/.test(format), '成品格式', '标题、正文和待确认事项齐全', '写清标题、正文和待确认事项'],
    [/核对|复核|检查/.test(verify) && /事实/.test(verify) && /待确认/.test(verify), '交稿校验', '有核对事实和标注缺失的指令', '要求核对事实，并标出待确认项'],
  ];
}

function differingLines(text, comparison) {
  const counts = new Map();
  const linesOf = value => value.split('\n').map(line => line.trim()).filter(Boolean);
  for (const line of linesOf(comparison)) counts.set(line, (counts.get(line) || 0) + 1);
  return linesOf(text).filter(line => {
    const remaining = counts.get(line);
    if (!remaining) return true;
    counts.set(line, remaining - 1);
    return false;
  });
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

const savedRun = {
  draft: weakDraft,
  versions: { A: weakDraft, B: null },
};

export function mountPrompt(root) {
  let tab = 'structure';
  let undoDraft;
  const section = element('section', 'prompt-lab');
  section.setAttribute('aria-label', '提示词工作台');
  section.innerHTML = [
    '<div class="prompt-lab__workspace">',
    '  <section class="prompt-lab__editor" aria-labelledby="prompt-editor-title">',
    '    <header class="prompt-lab__editor-header">',
    '      <div><p class="prompt-lab__subtitle">共享修理日 / 居民招募</p><h3 id="prompt-editor-title">提示词草稿</h3></div>',
    '      <output class="prompt-lab__count" aria-label="当前字数"></output>',
    '    </header>',
    '    <div class="prompt-lab__paper"><span class="prompt-lab__margin" aria-hidden="true"></span>',
    '      <textarea aria-labelledby="prompt-editor-title" maxlength="2400" spellcheck="false"></textarea>',
    '    </div>',
    '    <div class="prompt-lab__commands">',
    '      <button class="prompt-lab__primary" type="button" data-command="analyze">拆解结构</button>',
    '      <button type="button" data-command="example">按案例生成</button>',
    '      <button type="button" data-command="undo" hidden>撤回填入</button>',
    '    </div>',
    '    <div class="prompt-lab__snapshots" aria-label="保存版本">',
    '      <button type="button" data-command="save-a">保存为 A</button>',
    '      <button type="button" data-command="save-b">保存为 B</button>',
    '      <output class="prompt-lab__action" role="status"></output>',
    '    </div>',
    '  </section>',
    '  <section class="prompt-lab__inspector" aria-label="批注与对比">',
    '    <div class="prompt-lab__tabs" role="tablist" aria-label="检查草稿">',
    '      <button id="prompt-tab-structure" type="button" role="tab" data-tab="structure" aria-controls="prompt-panel">结构拆解</button>',
    '      <button id="prompt-tab-quality" type="button" role="tab" data-tab="quality" aria-controls="prompt-panel">质量检查</button>',
    '      <button id="prompt-tab-versions" type="button" role="tab" data-tab="versions" aria-controls="prompt-panel">版本对比</button>',
    '    </div>',
    '    <div class="prompt-lab__panel" id="prompt-panel" role="tabpanel" tabindex="0"></div>',
    '  </section>',
    '</div>',
  ].join('\n');
  root.append(section);

  const textArea = section.querySelector('textarea');
  const count = section.querySelector('.prompt-lab__count');
  const tabs = [...section.querySelectorAll('[data-tab]')];
  const panel = section.querySelector('.prompt-lab__panel');
  const status = section.querySelector('.prompt-lab__action');
  const undoButton = section.querySelector('[data-command="undo"]');
  textArea.value = savedRun.draft;

  function showStructure() {
    const entries = structureOf(savedRun.draft);
    const missing = entries.filter(item => item.pending).length;
    const summary = element('header', 'prompt-lab__panel-header');
    summary.append(
      element('h4', '', missing ? '找到 ' + (entries.length - missing) + ' 个要素' : '已找到六个要素'),
      element('p', '', '先找现有指令，再补足缺口。'),
    );
    const list = element('ol', 'prompt-lab__rows');
    for (const [index, entry] of entries.entries()) {
      const row = element('li', 'prompt-lab__row');
      const mark = element('span', 'prompt-lab__row-mark', String(index + 1).padStart(2, '0'));
      mark.setAttribute('aria-hidden', 'true');
      const name = element('strong', '', entry.label);
      const value = element('span', 'prompt-lab__row-value', entry.pending ? entry.sample : entry.value);
      const flag = element('span', 'prompt-lab__flag', entry.pending ? '待补' : entry.implicit ? '识别' : '已写');
      flag.dataset.status = entry.pending ? 'pending' : 'ready';
      row.append(mark, name, flag, value);
      list.append(row);
    }
    const footer = element('div', 'prompt-lab__panel-footer');
    const complete = element('button', '', '补齐结构');
    complete.type = 'button';
    complete.dataset.command = 'scaffold';
    footer.append(complete, element('span', '', '把缺失要素补成可编辑的字段'));
    panel.replaceChildren(summary, list, footer);
  }

  function showQuality() {
    const checks = checksFor(savedRun.draft);
    const matched = checks.filter(([passed]) => passed).length;
    const heading = element('header', 'prompt-lab__panel-header prompt-lab__panel-header--quality');
    heading.append(
      element('h4', '', matched + ' / ' + checks.length),
      element('p', '', '本地规则命中，可继续编辑后复查。'),
    );
    const list = element('ul', 'prompt-lab__rows');
    for (const [passed, label, hit, gap] of checks) {
      const row = element('li', 'prompt-lab__row');
      const marker = element('span', 'prompt-lab__row-mark', passed ? '✓' : '•');
      marker.dataset.status = passed ? 'ready' : 'pending';
      marker.setAttribute('aria-hidden', 'true');
      const flag = element('span', 'prompt-lab__flag', passed ? '命中' : '待补');
      flag.dataset.status = passed ? 'ready' : 'pending';
      row.append(marker, element('strong', '', label), flag, element('span', 'prompt-lab__row-value', passed ? hit : gap));
      list.append(row);
    }
    const footer = element('p', 'prompt-lab__panel-footer', '交稿前，人工核对事实、篇幅与待确认事项。');
    panel.replaceChildren(heading, list, footer);
  }

  function showVersions() {
    const { A, B } = savedRun.versions;
    const hasB = B !== null;
    const heading = element('header', 'prompt-lab__panel-header');
    heading.append(
      element('h4', '', hasB ? 'A → B 的变化' : '保存 B 后比较'),
      element('p', '', hasB ? '按行比较已保存的文本。' : 'A 预置为起始稿，在编辑区改写后保存为 B。'),
    );
    const controls = element('div', 'prompt-lab__version-tools');
    for (const slot of ['A', 'B']) {
      const button = element('button', '', '载入 ' + slot);
      button.type = 'button';
      button.disabled = savedRun.versions[slot] === null;
      button.dataset.command = 'load-' + slot.toLowerCase();
      controls.append(button);
    }
    const diff = element('div', 'prompt-lab__diff');
    let changes;
    if (hasB) {
      changes = [
        { name: '新增', origin: 'B', lines: differingLines(B, A), type: 'add' },
        { name: '移除', origin: 'A', lines: differingLines(A, B), type: 'remove' },
      ];
    } else {
      changes = [{ name: '起始稿', origin: 'A', lines: A ? A.split('\n') : [], type: 'base' }];
    }
    for (const change of changes) {
      const band = element('section', 'prompt-lab__diff-band');
      band.dataset.kind = change.type;
      band.append(element('h5', '', change.name + ' · ' + change.origin + (hasB ? '（' + change.lines.length + ' 行）' : '')));
      const list = element('ul', '');
      for (const line of change.lines) list.append(element('li', '', line));
      if (!change.lines.length) list.append(element('li', 'prompt-lab__diff-empty', '无内容'));
      band.append(list);
      diff.append(band);
    }
    if (hasB && !changes.some(change => change.lines.length)) {
      const comparison = A === B ? '两版内容相同。' : '行内容相同，行序或留白有变化。';
      diff.prepend(element('p', 'prompt-lab__diff-message', comparison));
    }
    panel.replaceChildren(heading, controls, diff);
  }

  function render() {
    count.textContent = Array.from(savedRun.draft).length + ' 字';
    undoButton.hidden = undoDraft === undefined;
    for (const button of tabs) {
      const selected = button.dataset.tab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', 'prompt-tab-' + tab);
    if (tab === 'structure') showStructure();
    if (tab === 'quality') showQuality();
    if (tab === 'versions') showVersions();
  }

  function replaceDraft(next, message) {
    if (next !== savedRun.draft) undoDraft = savedRun.draft;
    savedRun.draft = next;
    textArea.value = next;
    status.textContent = message;
    render();
  }

  section.addEventListener('input', event => {
    if (event.target !== textArea) return;
    savedRun.draft = textArea.value;
    // An explicit replacement can be undone until the learner starts editing it.
    undoDraft = undefined;
    status.textContent = '';
    render();
  });

  section.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.tab) {
      tab = button.dataset.tab;
      render();
      return;
    }
    switch (button.dataset.command) {
      case 'analyze':
        tab = 'structure';
        status.textContent = '已拆解当前草稿';
        render();
        break;
      case 'example':
        tab = 'structure';
        replaceDraft(caseDraft, '已填入共享修理日示例');
        break;
      case 'undo':
        savedRun.draft = undoDraft;
        textArea.value = undoDraft;
        undoDraft = undefined;
        status.textContent = '已恢复上一份草稿';
        render();
        textArea.focus();
        break;
      case 'scaffold': {
        const entries = structureOf(savedRun.draft);
        const missing = entries.filter(entry => entry.pending && !entry.value);
        if (!missing.length) {
          status.textContent = '已有结构字段，可直接编辑';
          textArea.focus();
          break;
        }
        let draft = savedRun.draft.trimEnd();
        for (const entry of missing) {
          const tag = '【' + entry.tag + '】';
          const placeholder = tag + '（待填写：' + entry.sample + '）';
          const lines = draft.split('\n');
          const emptyLine = lines.findIndex(line => line.trim() === tag);
          if (emptyLine !== -1) lines[emptyLine] = placeholder;
          else lines.push(placeholder);
          draft = lines.filter(Boolean).join('\n');
        }
        if (draft.length > textArea.maxLength) {
          status.textContent = '草稿篇幅已满，请先删减内容';
        } else {
          replaceDraft(draft, '已在草稿中补入待填写字段');
          textArea.focus();
        }
        break;
      }
      case 'save-a':
      case 'save-b': {
        if (!savedRun.draft.trim()) {
          status.textContent = '请先写入要保存的提示词';
          textArea.focus();
          return;
        }
        const version = button.dataset.command.endsWith('a') ? 'A' : 'B';
        savedRun.versions[version] = savedRun.draft;
        status.textContent = '已保存版本 ' + version;
        render();
        break;
      }
      case 'load-a':
      case 'load-b': {
        const version = button.dataset.command.endsWith('a') ? 'A' : 'B';
        replaceDraft(savedRun.versions[version], '已载入版本 ' + version);
        textArea.focus();
        break;
      }
    }
  });

  section.addEventListener('keydown', event => {
    if (!tabs.includes(event.target)) return;
    const current = tabs.indexOf(event.target);
    const next = { ArrowRight: (current + 1) % tabs.length, ArrowLeft: (current + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    tab = tabs[next].dataset.tab;
    render();
    tabs[next].focus();
  });

  render();
  return () => section.remove();
}
