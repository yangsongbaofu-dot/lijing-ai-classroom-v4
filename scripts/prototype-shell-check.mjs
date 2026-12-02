import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
  const url = pathToFileURL(resolve('dist', 'prototypes.html')).href;
  await page.goto(url);
  for (const [scene, title] of Object.entries({ universe: 'AI 数字宇宙', prompt: '提示词编译实验室', agents: 'Multi-Agent 指挥中心' })) {
    await page.getByRole('button', { name: title, exact: true }).click({ timeout: 4000 });
    assert.equal(await page.locator('h1').textContent(), title);
    assert.ok(await page.locator('[data-scene-host] button').count(), scene);
    assert.equal(await page.locator('video, audio').count(), 0);
  }
} finally {
  await browser.close();
}
