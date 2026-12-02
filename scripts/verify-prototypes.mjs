import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const out = 'evidence/prototypes';
const url = pathToFileURL(resolve('dist/prototypes.html')).href;
const args = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'];
const browser = await chromium.launch({ args });
const exceptions = [];
const report = [];
await mkdir(out, {recursive: true});

const open = async (width, height, id) => {
  const page = await browser.newPage({viewport: {width, height}, offline: true, reducedMotion: 'reduce'});
  page.on('pageerror', (error) => exceptions.push(error.message));
  await page.goto(url + '#' + id);
  return page;
};
const snap = (page, name) => page.screenshot({path: out + '/' + name + '.png', fullPage: true, animations: 'disabled'});
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const check = (condition, name) => { assert.ok(condition, name); report.push(name); };

try {
  let page = await open(1440, 900, 'universe');
  await page.locator('[data-atlas-mode="webgl"]').waitFor({ timeout: 15000 });
  await page.waitForTimeout(350);
  check(await page.locator('canvas').evaluate((canvas) => canvas.width > 300 && canvas.height > 200), '数字宇宙实际进入 WebGL 模式');
  await snap(page, '01-universe-map');
  await page.locator('[data-atlas-task]').nth(1).click();
  check(await page.locator('[data-atlas-task]').nth(1).getAttribute('aria-pressed') === 'true', '数字宇宙切换任务并更新推荐路径');
  const atlasMode = page.locator('[data-atlas-mode]');
  const atlasCanvas = atlasMode.locator('canvas');
  await atlasCanvas.focus();
  await page.keyboard.press('ArrowLeft');
  await page.getByRole('button', {name: '重置视角'}).click();
  await page.waitForTimeout(250);
  await snap(page, '02-universe-route');
  check(await noOverflow(page), '数字宇宙 1440 像素宽无横向溢出');
  await page.close();

  page = await open(1440, 900, 'prompt');
  const editor = page.locator('textarea');
  const original = await editor.inputValue();
  await page.getByRole('button', {name: '拆解结构'}).click();
  check(await page.getByRole('heading', {name: /找到/}).count() > 0, '提示词解析起始草稿');
  await snap(page, '03-prompt-dissection');
  await page.getByRole('button', {name: '补齐结构'}).click();
  check((await editor.inputValue()).includes('待填写'), '提示词补齐可编辑的缺失字段');
  await page.getByRole('button', {name: '撤回填入'}).click();
  check(await editor.inputValue() === original, '提示词恢复写入前内容');
  await page.getByRole('button', {name: '按案例生成'}).click();
  check((await editor.inputValue()).includes('场地待确认'), '提示词案例生成包含真实约束');
  await page.getByRole('tab', {name: '质量检查'}).click();
  await snap(page, '04-prompt-quality');
  await editor.fill((await editor.inputValue()) + '\n补充：交由活动负责人核对。');
  await page.getByRole('button', {name: '保存为 B'}).click();
  await page.getByRole('tab', {name: '版本对比'}).click();
  check((await page.getByRole('tabpanel').textContent()).includes('交由活动负责人核对'), '提示词 A/B 对比显示手工编辑内容');
  await snap(page, '05-prompt-compare');
  check(await noOverflow(page), '提示词实验室 1440 像素宽无横向溢出');
  await page.close();

  page = await open(1440, 900, 'agents');
  const step = page.getByRole('button', {name: '单步推进'});
  await step.click();
  await step.click();
  check(await page.locator('.agents-node').filter({hasText: '执行中'}).count() === 2, '协作演练同时启动研究和创作');
  await snap(page, '06-agents-parallel');
  await step.click();
  check((await page.locator('[data-agent-node="review"]').textContent()).includes('待依赖'), '协作演练审核等待两项依赖');
  await step.click();
  await step.click();
  check((await page.locator('[data-agent-node="review"]').textContent()).includes('核验未通过'), '协作演练先拦下写错场地的初稿');
  check(await page.getByRole('button', {name: '批准演练稿'}).isDisabled(), '协作演练在审核失败时锁住批准');
  await snap(page, '07-agents-failure');
  for (let i = 0; i < 3; i++) await step.click();
  await page.getByRole('button', {name: '退回复核'}).click();
  await page.getByRole('button', {name: '复核退回稿'}).click();
  await step.click();
  await page.getByRole('button', {name: '批准演练稿'}).click();
  check((await page.locator('.agents-trail').textContent()).includes('负责人批准'), '协作演练经退回、复核与再次批准结束');
  await snap(page, '08-agents-approved');
  check(await noOverflow(page), '指挥中心 1440 像素宽无横向溢出');
  await page.close();

  for (const id of ['universe', 'prompt', 'agents']) {
    page = await open(390, 844, id);
    await page.waitForTimeout(250);
    check(await noOverflow(page), id + ' 手机视口无横向溢出');
    await snap(page, 'mobile-' + id);
    await page.close();
  }

  page = await browser.newPage({ offline: true, viewport: {width: 1440, height: 900}, reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/i.test(kind) ? null : original.call(this, kind, ...args);
    };
  });
  await page.goto(url + '#universe');
  await page.locator('[data-atlas-mode="2d"]').waitFor();
  await page.locator('[data-atlas-task]').nth(2).click();
  check(await page.locator('[data-atlas-task]').nth(2).getAttribute('aria-pressed') === 'true', '强制禁用 WebGL 时二维路径仍可用');
  await snap(page, '09-universe-2d');
  await page.close();

  check(exceptions.length === 0, '现场交互无未捕获脚本异常');
  await writeFile(out + '/interaction.json', JSON.stringify({viewport: [1440, 900], mode: 'offline', checks: report}, null, 2));
  for (const item of report) console.log('✓ ' + item);
} finally {
  await browser.close();
}
