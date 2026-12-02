import { mountUniverse } from './scenes/universe.js';
import { mountPrompt } from './scenes/prompt.js';
import { mountAgents } from './scenes/agents.js';
import './scenes/universe.css';
import './scenes/prompt.css';
import './scenes/agents.css';

const scenes = { universe: mountUniverse, prompt: mountPrompt, agents: mountAgents };
const num = (index) => String(index + 1).padStart(2, '0');
const icons = {
  prev: '<path d="m14 6-6 6 6 6M8 12h12"/>',
  next: '<path d="m10 6 6 6-6 6M4 12h12"/>',
  full: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};
const icon = (name) => `<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;

export function start({ prototype = false, sections, pages }) {
  const app = document.querySelector('#app');
  const hashIndex = () => pages.findIndex((entry) => '#' + entry.id === location.hash);
  let index = Math.max(0, hashIndex());
  let cleanup;
  app.innerHTML = `
    <div class="deck ${prototype ? 'deck--prototype' : ''}">
      <header class="deck-header">
        <div class="brand"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span><strong>丽景社区</strong><small>AI 实战公开课</small></span></div>
        <nav class="section-nav" aria-label="${prototype ? '原型导航' : '课程章节'}">
          ${sections.map((section, number) => `<button type="button" data-section="${number}"><span class="section-number" aria-hidden="true">${num(number)}</span><span>${section.label}</span>${prototype ? '' : `<small>${section.time}</small>`}</button>`).join('')}
        </nav>
        <div class="header-tools">
          ${prototype ? '<span class="version">V4.0 原型</span>' : '<span class="version">V4.0</span><button type="button" data-action="contents">' + icon('list') + '<span>目录</span></button>'}
          <button type="button" data-action="fullscreen" aria-label="全屏" title="全屏">${icon('full')}</button>
        </div>
      </header>
      <main id="slide" class="slide" aria-labelledby="slide-title"></main>
      ${prototype ? '' : `
        <footer class="deck-footer">
          <div class="schedule"><strong data-page-count></strong><span data-timing></span></div>
          <div class="progress-track" aria-hidden="true"><span></span></div>
          <div class="page-controls"><button type="button" data-action="prev" aria-label="上一页">${icon('prev')}<span>上一页</span></button><button type="button" data-action="next" aria-label="下一页"><span>下一页</span>${icon('next')}</button></div>
        </footer>
        <dialog class="contents" aria-labelledby="contents-title">
          <div class="contents-heading"><h2 id="contents-title">45 分钟课程</h2><button type="button" data-action="close" aria-label="关闭目录">${icon('close')}</button></div>
          <nav aria-label="逐页目录">${pages.map((entry, number) => `<button type="button" data-page="${number}"><span>${num(number)}</span><strong>${entry.title}</strong><small>${entry.time}</small></button>`).join('')}</nav>
        </dialog>`}
    </div>`;

  const slide = app.querySelector('#slide');
  const dialog = app.querySelector('dialog');
  const fullscreen = app.querySelector('[data-action="fullscreen"]');
  fullscreen.hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? '退出全屏' : '全屏';
    fullscreen.setAttribute('aria-label', label);
    fullscreen.title = label;
  });

  function render(focus = false) {
    cleanup?.();
    cleanup = undefined;
    const entry = pages[index];
    app.querySelectorAll('[data-section]').forEach((button) => {
      if (Number(button.dataset.section) === entry.section) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    slide.className = 'slide' + (entry.scene ? ' slide--live' : ' slide--' + entry.type);
    if (entry.scene) {
      slide.innerHTML = `
        <div class="scene-heading">
          <h1 id="slide-title" tabindex="-1">${entry.title}</h1>
          <p>${entry.take}</p>
        </div>
        <div class="scene-host" data-scene-host></div>`;
      cleanup = scenes[entry.scene](slide.querySelector('[data-scene-host]'));
    } else {
      entry.draw(slide, entry, icon);
    }
    if (!prototype) {
      app.querySelector('[data-page-count]').textContent = `${num(index)} / ${pages.length}`;
      app.querySelector('[data-timing]').textContent = entry.time;
      app.querySelector('.progress-track span').style.width = ((index + 1) / pages.length * 100) + '%';
      app.querySelector('[data-action="prev"]').disabled = index === 0;
      app.querySelector('[data-action="next"]').disabled = index === pages.length - 1;
      dialog.querySelectorAll('[data-page]').forEach((button, number) => {
        if (number === index) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      });
    }
    if (focus) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      slide.querySelector('h1').focus({ preventScroll: true });
    }
  }

  function go(target) {
    if (target < 0 || target >= pages.length || target === index) return;
    index = target;
    history.pushState(null, '', '#' + pages[index].id);
    render(true);
  }

  app.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { section, page, action } = button.dataset;
    if (section !== undefined) go(pages.findIndex((entry) => entry.section === Number(section)));
    if (page !== undefined) {
      dialog.close();
      go(Number(page));
    }
    if (action === 'prev') go(index - 1);
    if (action === 'next') go(index + 1);
    if (action === 'contents') dialog.showModal();
    if (action === 'close') dialog.close();
    if (action === 'fullscreen') {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        fullscreen.title = '可用浏览器菜单进入全屏';
      }
    }
  });

  window.addEventListener('hashchange', () => {
    const target = Math.max(0, hashIndex());
    if (target !== index) {
      index = target;
      render(true);
    }
  });
  if (!prototype) window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented || dialog.open) return;
    if (event.target.closest?.('input, textarea, button, select, summary, a, canvas, [contenteditable], [role="tablist"]')) return;
    const offset = { ArrowLeft: -1, ArrowRight: 1, PageUp: -1, PageDown: 1 }[event.key];
    if (offset) {
      event.preventDefault();
      go(index + offset);
    }
  });

  render();
}

