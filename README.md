# 丽景社区 AI 实战公开课 V4.0

公开入口 [共享修理日](https://yangsongbaofu-dot.github.io/lijing-ai-classroom-v4/)。

45 分钟，10 页。通过同一社区公益活动练习选择工具、写清提示词、复用做法和检查协作产出。逐页讲稿见 [presenter-guide.md](presenter-guide.md)。课程提供可复用的 [招募稿核查 Skill](skill-template.md)。

## 使用

- 线上直接打开，离线双击 index.html。带有 hash 的地址可直达演示页。
- 目录可以直接跳页。投影时可进入全屏，使用方向键切换页面。输入框与三维图谱获得焦点时，方向键控制当前操作。
- 三维图谱需要 WebGL2。不可用时显示可操作的二维关系图。
- 提示词检查使用本地文本规则。协作场景为本地模拟。练习里的审批只改变演示状态。
- 三段无声录屏位于 evidence/recordings，是操作记录。课件中无媒体播放组件。

## 构建

需要 Node.js 22 或更新版本。运行 npm ci 和 npm run build，得到 dist/index.html。原型用 npm run build:prototype 生成 dist/prototypes.html。两者均内联脚本与样式，课堂无需联网或安装依赖。Three.js 依赖通过 package-lock.json 固定，许可证同时嵌入 HTML。

安装 Chromium 测试浏览器后，运行 npm run verify 和 node scripts/verify-prototypes.mjs。录屏使用 node scripts/capture-silent-scenarios.mjs，另需系统 PATH 中有 FFmpeg。

src/course.js 和 src/course.css 负责课程内容与版式，src/shell.js 负责导航，src/scenes 存放三座实验台的实现。发布入口从 dist/index.html 构建取得。

## 版本

V4.0 在独立仓库发布。V3.0 的 GitHub Pages 保持原入口。V3.0 归档压缩包及完整 Git 历史另存于本机「交付与备份」。
