# V4.0 最终交付 QA 报告

本轮范围为已有课件的文件核对、下载验证、归档和交付。记录时间为 2026 年 12 月 2 日，时区 Asia/Shanghai。项目目录为 D:/项目演示/lijing-ai-classroom-v4。

## 实际文件核对

| 项目 | 实际位置 | 结果 |
| --- | --- | --- |
| 完整离线课件 | index.html | 存在，673594 字节，包含脚本、样式和 Three.js。 |
| 完整源代码 | src/、scripts/、package.json、package-lock.json | 实际文件存在，包含课程、导航、三个场景和构建脚本。 |
| 视觉资产 | src/scenes/、evidence/course/、evidence/prototypes/ | 场景由源代码绘制，使用系统字体；截图证据存在。 |
| 第三方授权 | THIRD-PARTY-LICENSES.txt | 已单列 Three.js MIT 授权，离线 HTML 同时内嵌。 |
| 逐页讲稿 | presenter-guide.md | 存在，覆盖 10 页，时间区间从 00–03 至 40–45 分钟。 |
| 三段无声录屏 | evidence/recordings/ | 三个实际 MP4 文件已存在，本轮复用现有录屏。 |
| 独立验收报告 | independent-review.md | 存在，按五个维度描述证据与限制。 |
| QA 报告 | QA-report.md | 原交付缺少此独立文件，本轮已实际生成。 |
| 交付复核 | DELIVERY.json、evidence/delivery-*.log | 本轮由主任务核对，原独立验收报告实际保留。 |

## 本轮执行验证

本轮重新运行公开和离线课件检查。两次都走查十页，验证目录、前后导航、键盘、审核练习、Skill 反例与发布决定，并在 360、768、1366 像素宽检查横向溢出。两次运行均正常退出。Agent 状态机的三项测试正常退出。这些结果证明对应操作可重复，作品质量仍由用户人工验收。

公开验证使用新建 Chromium 上下文，未加载用户登录状态。公开入口为 https://yangsongbaofu-dot.github.io/lijing-ai-classroom-v4/ 。下载文件的字节数、SHA-256、HTTP 状态和录屏轨道由 DELIVERY.json 留档。

实际日志为 evidence/delivery-public-browser.log、evidence/delivery-offline-browser.log、evidence/delivery-agents-test.log 和 evidence/delivery-files.log。ZIP 使用 Python zipfile 校验 CRC，并与实际本地文件核对。

## 服务错误与进度

原日志记录两次 get_channel_failed，分别发生于北京时间 15:30:28 和 15:33:36。服务返回暂不支持所选模型。错误及原始 request id 已提取到 evidence/model-service-check.json。

当前运行模型为 gpt-6.1-sol，本轮已成功执行工具、浏览器检查和文件生成。配置文件保存的默认模型为 gpt-6.2-sol。已有 V4.0 目录和 Git 提交继续使用，V3.0 压缩备份和完整 Git 历史仍在 D:/项目演示/交付与备份/。

## 交付方式与未完成项

本会话可用的附件工具只接受 Git 工作区或 PR，缺少二进制文件上传接口。本轮会将实际交付文件复制到当前会话工作区，通过本地文件链接及匿名公开下载链接提供。原生二进制附件卡片交付标记为未完成。

现场 45 分钟授课、教室投影设备表现和用户人工评分尚未验证。1280×720 下三个实验台需要少量纵向滚动。提示词检查使用本地规则，存在语义冲突仍显示 6/6 的情况。Multi-Agent 场景明确标记模拟执行。

本轮另发起的独立交付审计子任务返回了询问任务的空泛回复，未生成审计文件，标记为未完成。现有 independent-review.md 作为此前独立复核成果随包交付。
