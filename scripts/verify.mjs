import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']});
const base = process.env.LIJING_COURSE_URL ?? pathToFileURL(resolve('dist/index.html')).href;
const evidence = 'evidence/course';
await mkdir(evidence, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: base.startsWith('file:'), reducedMotion: 'reduce' });
  const errors = [];
  const captures = [];
  page.on('pageerror', error => errors.push(error.message));
  const ids = ['brief','choose','universe','prompt-basics','prompt','factcheck','skill','agents','release','recap'];
  await page.goto(base);
  assert.match(await page.locator('h1').textContent(), /共享修理日/);
  await page.getByRole('button', {name: '目录'}).click();
  assert.equal(await page.getByRole('dialog').locator('[data-page]').count(), 10);
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '下一页'}).click();
  assert.match(page.url(), /#choose$/);
  await page.goBack();
  await page.waitForFunction(() => !location.hash);
  await page.locator('h1').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(page.url(), /#choose$/);

  for (const [index, id] of ids.entries()) {
    await page.goto(base + '#' + id);
    assert.equal(await page.locator('h1').count(), 1, id);
    assert.equal(await page.locator('audio,video').count(), 0, id);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, id);
    if (id === 'universe') await page.locator('[data-atlas-mode="webgl"]').waitFor();
    if (id === 'factcheck') {
      await page.locator('[data-choice="3"]').click();
      assert.match(await page.getByRole('status').textContent(), /0\/3.*可以保留/);
      await page.locator('[data-choice="0"]').click();
      assert.match(await page.getByRole('status').textContent(), /现场|范围|场地/);
      await page.locator('[data-choice="1"]').click();
      await page.locator('[data-choice="2"]').click();
      assert.match(await page.getByRole('status').textContent(), /3\/3|3 项/);
    }
    if (id === 'skill') {
      await page.getByRole('button', {name: '代入本次活动'}).click();
      assert.match(await page.locator('output').textContent(), /场地待确认/);
      await page.getByRole('button', {name: '跑一次反例'}).click();
      assert.match(await page.locator('output').textContent(), /拦截/);
      await page.locator('[data-skill-source]').fill('一楼公共教室');
      await page.locator('[data-skill-draft]').fill('一楼公共教室');
      await page.getByRole('button', {name: '检查当前输入'}).click();
      assert.match(await page.locator('output').textContent(), /通过场地检查.*一楼公共教室/);
    }
    if (id === 'release') {
      await page.getByRole('button', {name: '直接发布'}).click();
      assert.match(await page.getByRole('status').textContent(), /场地/);
      await page.getByRole('button', {name: '批准文案，暂缓发布'}).click();
      assert.match(await page.getByRole('status').textContent(), /通过/);
    }
    captures.push(await page.screenshot({path: evidence + '/' + String(index + 1).padStart(2, '0') + '-' + id + '.png', fullPage: true}));
  }
  assert.deepEqual(errors, []);
  console.log('10 页、课堂目录、前进/返回、键盘导航、审核训练、Skill 反例与发布决策已验证。');
  console.log('截图 ' + captures.length + ' 张，模式 ' + (base.startsWith('file:') ? '离线文件' : '公开链接'));
  await page.close();

  for (const width of [360, 768, 1366]) {
    const mobile = await browser.newPage({viewport: {width, height: 768}, offline: base.startsWith('file:')});
    for (const id of ids) {
      await mobile.goto(base + '#' + id);
      assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + ' ' + id);
    }
    await mobile.close();
  }
  console.log('360、768、1366 像素视口全 10 页无横向溢出。');
} finally {
  await browser.close();
}
