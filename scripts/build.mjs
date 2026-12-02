import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const prototype = process.argv.includes('--prototype');
const result = await build({
  stdin: {
    contents: "import './src/base.css'; import * as course from " + JSON.stringify(prototype ? "./src/prototype.js" : "./src/course.js") + "; import { start } from './src/shell.js'; start(course);",
    resolveDir: process.cwd()
  },
  bundle: true, write: false, outdir: 'dist', entryNames: 'bundle', minify: true, legalComments: 'none',
  target: ['chrome105', 'firefox115', 'safari16'],
});
const get = (extension) => result.outputFiles.find((file) => file.path.endsWith(extension)).text;
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b1822">
<meta name="description" content="丽景社区 AI 实战公开课 V4.0。用同一个社区公益活动练习选工具、写提示词与组织 AI 协作。">
<title>丽景社区 · AI 实战公开课 V4.0</title>
<style>${get('.css')}</style>
</head>
<body>
<div id="app"></div>
<noscript>请启用 JavaScript 以操作课件。</noscript>
<script>${get('.js').replace(/<\/script/gi, '<\\/script')}</script>
<!-- Three.js license
${license}
-->
</body>
</html>`;
await mkdir('dist', { recursive: true });
const path = prototype ? 'dist/prototypes.html' : 'dist/index.html';
await writeFile(path, html);
console.log(`${path} · ${Buffer.byteLength(html).toLocaleString()} bytes`);
