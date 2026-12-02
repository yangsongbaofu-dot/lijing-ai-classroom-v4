import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const root = process.cwd();
const publicUrl = 'https://yangsongbaofu-dot.github.io/lijing-ai-classroom-v4/';
const downloads = 'https://github.com/yangsongbaofu-dot/lijing-ai-classroom-v4/releases/download/v4.0.0/';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const files = ['index.html', 'presenter-guide.md', 'independent-review.md',
  'evidence/recordings/01-ai-universe.mp4', 'evidence/recordings/02-prompt-lab.mp4',
  'evidence/recordings/03-multi-agent.mp4'];
const report = { checkedAt: new Date().toISOString(), project: root, publicUrl,
  anonymousHttp: [], browser: {}, media: [], sourceInventory: [] };
for (const path of files) {
  const local = await readFile(path);
  const remoteUrl = path === 'index.html' ? publicUrl : downloads + path.split('/').at(-1);
  const download = spawnSync('curl.exe', ['-q', '--location', '--silent', '--show-error', '--fail',
    '--connect-timeout', '20', '--max-time', '60', '--user-agent', 'Lijing-V4-Delivery-Check',
    '--write-out', '%{stderr}%{http_code}', remoteUrl], {windowsHide:true, maxBuffer:32*1024*1024});
  assert.equal(download.status, 0, remoteUrl + ' ' + download.stderr?.toString());
  assert.equal(download.stderr.toString().trim(), '200', remoteUrl);
  const remote = download.stdout;
  assert.equal(hash(local), hash(remote), path);
  const entry = {path: resolve(path), bytes: local.length, sha256: hash(local), url: remoteUrl,
    status: 200, matchesLocal: true, authorizationSent: false};
  report.anonymousHttp.push(entry);
  if (path.endsWith('.mp4')) {
    const probe = spawnSync('ffprobe', ['-v','error','-show_streams','-show_format','-of','json',path],
      {encoding:'utf8', windowsHide:true});
    assert.equal(probe.status, 0, path);
    const metadata = JSON.parse(probe.stdout);
    assert.equal(metadata.streams.length, 1);
    const stream = metadata.streams[0];
    assert.equal(stream.codec_type, 'video');
    assert.equal(stream.codec_name, 'h264');
    assert.equal(stream.width, 1440);
    assert.equal(stream.height, 900);
    report.media.push({path: resolve(path), codec: stream.codec_name, width:stream.width,
      height:stream.height, audioTracks:0, duration:Number(metadata.format.duration)});
  }
}
async function inventory(directory) {
  for (const entry of await readdir(directory, {withFileTypes:true})) {
    const path=resolve(directory,entry.name);
    if (entry.isDirectory()) await inventory(path);
    else { const bytes=await readFile(path); report.sourceInventory.push({path:relative(root,path).replaceAll('\\','/'),bytes:bytes.length,sha256:hash(bytes)}); }
  }
}
await inventory('src');
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  assert.equal((await context.cookies()).length, 0);
  const page=await context.newPage();
  const response=await page.goto(publicUrl);
  assert.equal(response.status(),200);
  assert.match(await page.locator('h1').textContent(), /共享修理日/);
  assert.equal(await page.locator('audio,video').count(),0);
  report.browser={newContext:true,cookiesBeforeNavigation:0,authStateLoaded:false,
    status:response.status(),title:await page.title(),url:page.url(),mediaElements:0};
} finally {await browser.close();}
await writeFile('DELIVERY.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({anonymousDownloads:report.anonymousHttp.length,
  byteIdentical:true,sourceFiles:report.sourceInventory.length,media:report.media,browser:report.browser},null,2));
