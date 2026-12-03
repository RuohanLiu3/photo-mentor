# 取景 FRAME · 手机摄影导师框架

**本移植版维护与发布： [RuohanLiu3](https://github.com/RuohanLiu3)。**
原项目来源与版本记录见下方“发布边界”；保留原作者贡献和来源说明。

取景提供现场人像指导和内置摄影练习。人像导师从一张现场照生成拍摄方案、机位图、模特动作图、手机或相机参数以及参考成片。

**在线体验：[取景 FRAME](https://ruohanliu3.github.io/photo-mentor/)**。手机或电脑浏览器均可直接打开，无需启动本地服务器。

## 中英一键切换 / Language switch

点击页面右上角 **English / 中文** 即可切换。雪谷、木屋弹窗、黑板练习、课程、模拟器、器材、个人记录和人像导师共用语言设置；刷新后仍会记住选择。切换不会重置参数、已选照片或练习进度。你输入的器材名称、备注和照片文件名保持原样。

Use **English / 中文** in the header to switch the whole interface. Your choice is remembered across reloads and synchronized with cabin workbenches. Switching preserves settings, selected photos, and practice progress. Personal text and filenames stay as entered.

AI 请求会携带当前语言，后端配置完成后会按该语言生成新方案；这不会自动开通线上 AI，也不会重新翻译已经生成的个人内容。维护译文请编辑 `src/i18n/messages.ts`；React 在渲染时翻译界面文字，雪谷的原生界面及画布招牌单独同步。

## 可以体验什么

| 模块 | 已实现 |
| --- | --- |
| 手机导航 | 首页、拍摄、学习、器材、我的；兼容旧 hash 路由 |
| AI 人像导师 | 现场照上传、设备适配、指导图、参考成片、试拍反馈。在线模型需要配置服务端。 |
| 拍摄体验 | 设备与目标准备、三组示例、一个主要动作、现场限制、参考卡、调整选择、前后对比、偏好与原因 |
| 异步流程 | 延迟的内置数据来源、取消、失败重试、无法判断、无变化；上下文版本与旧响应隔离 |
| 器材探索 | 需求问卷、四套虚构教学组合、本地匹配理由、详情、最多三套比较、收藏与加入我的器材 |
| 机型模拟器 | 机型窗口、完整通用配置、正背顶三面热点、M/A/S 参数联动、自由体验和三类任务；未覆盖型号可记录 |
| 学习 | 原有曝光、景深、构图三课，滑杆、刻度、微调、规则反馈、提示及进度恢复 |
| 我的 | 常用设备档案、收藏、已有套装、课程提交、拍摄判断、继续体验、清除本机数据 |
| 个人图片 | 选择两张本机图片、手动并排或切换比较、同步缩放和观察位置、保存文字判断；不套用示例建议 |

器材金额仅为预算筛选演示，不是真实商品现价。通用模拟器不声称精确复现任何实际型号或镜头画质。人像导师可通过手机的系统拍照入口取图。摄影练习仍可直接离线使用内置示例。

## 本地运行与检查

项目要求 Node.js 22.12 及以上，CI 配置使用 Node.js 24。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。开发服务器只监听本机。

```sh
npm test
npm run build
npm run format:check
npm run preview
```

`build` 包括 TypeScript 检查，产物位于 `dist/`。开发环境的拍摄页提供折叠的“开发验收场景”，可检查延迟、失败、无可靠建议及无变化；生产构建隐藏该入口。

## 连接人像 AI
本地使用 Node 24，复制 `.env.example` 为 `.env`，在其中设置网站项目的 `OPENAI_API_KEY`。从两个终端分别运行 `npm run api` 和 `npm run dev`，开发服务器会把 `/api/portrait` 转发给本机的 8787 端口。访客直接从 `#/portrait` 使用。

生产前端在 GitHub Pages。[按仓库 Blueprint 部署 Render 后端](https://render.com/deploy?repo=https://github.com/RuohanLiu3/photo-mentor)，在 Render 的环境变量中填写项目密钥。模型默认使用 `gpt-5.4-mini` 和 `gpt-image-2.5-sunburst`，可用 `OPENAI_VISION_MODEL` 与 `OPENAI_IMAGE_MODEL` 覆盖。服务启动后，访问其 `/api/portrait/status` 可检查是否配置了密钥。实际模型权限和账单状态需通过生成验证。

在 GitHub 仓库 Actions 的 **Variables** 添加 `PORTRAIT_API_ORIGIN`，值为 Render 分配的 HTTPS 服务根地址，然后重新运行 **Deploy GitHub Pages**。未配置服务地址时，页面支持本机选图和窗边示例，并显示配置状态。

网站默认最多同时发起 3 个模型请求。单实例每滚动 24 小时提供 24 个调用名额，可调整 `PORTRAIT_DAILY_CALLS`。每次分析预留两个名额（分析和成片各一个），成片失败时可另外重试一次。计数保存在内存，实例重启会重置。服务端临时在内存保留压缩照片供本次成片生成，成功后释放，未完成的会话约 10 分钟后过期。

## 主要代码

- `src/App.tsx`：路由、共享状态、跨模块传递与个人图片生命周期。
- `src/coaching.ts`：帧、指导、比较接口及带版本的示例会话；`src/components/coach/FixtureScene.tsx` 是对应图示。
- `src/gear.ts`：教学套装、需求匹配与对比规则。
- `src/simulator.ts`：机型配置、热点、曝光模式与任务状态。
- `src/domain.ts`、`src/learning.ts`：原有教学规则与课程进度。
- `src/storage.ts`、`src/framework.ts`、`src/hooks/useLocalState.ts`：兼容旧记录的存储、档案、路由与保存失败提示。
- `src/pages/`：独立页面；`tests/`：行为与数据恢复测试。

## 本机数据

示例进度、器材探索、模拟练习和档案分别保存于版本化的本机存储，旧 `frame` 练习记录兼容读取。收藏不会自动成为已有器材；临时进入模拟或拍摄不会静默修改常用档案。

手动对比页的个人照片只保留临时预览对象，跨页面可继续查看，刷新后需要重新选择；照片内容、文件名和预览 URL 不写入文字记录。手动对比在本机进行。AI 人像导师页在访客点击生成后将压缩照片经网站服务端提交给 OpenAI。存储不可用时显示提示，当前体验仍可继续。

## 发布边界

2026-12-02 移植至 [RuohanLiu3/photo-mentor](https://github.com/RuohanLiu3/photo-mentor)，来源为 [tianjianluo33-sketch/photo-mentor](https://github.com/tianjianluo33-sketch/photo-mentor) 的 `3b83a377b5d25e7ccd0fed3f1ea8d5ed2272defc`。保留原项目实现及历史说明。首页现为雪线摄影谷，人像导师入口为 `#/portrait`。此移植未配置真实 AI 服务；可使用内置示例和本机选图，真实生成需另行配置后端与密钥。

以下为原项目历史验收记录：

2026-09-27 已将当前网站提交到公开 GitHub 仓库，并发布到 GitHub Pages。发布源码为 `309fdba`；[CI](https://github.com/tianjianluo33-sketch/photo-mentor/actions/runs/36373157126) 与 [Pages 部署](https://github.com/tianjianluo33-sketch/photo-mentor/actions/runs/36373157160) 均成功。公开 HTML、JavaScript 和 CSS 已与本地生产构建逐字节核对一致。

线上首页、五项导航和框内快门调节已通过桌面浏览器的手机尺寸检查；实体 iPhone / Android 的操作与硬件能力仍待实机验收。产品计划 PDF、截图和临时产物保留在本地，不随源码上传。

现有 `.github/workflows/pages.yml` 配置会在 `main` 分支代码推送后测试、构建并发布。项目采用 hash 路由与 `base: './'`，适配静态托管的仓库子路径。单独修改 Markdown 不触发该部署工作流。

## 后续顺序

1. 接入手机摄像头来源，单独验证权限、后置镜头、采样、横竖屏、启停与后台恢复。
2. 在部署环境中持续验证生成费用、成片还原度和现场可操作性。
3. 依据官方说明书逐台补齐真实机型；核实器材规格、卡口、地区价格与更新时间。
4. 在实际手机和现场场景中检验操作与改善效果，再考虑扩大能力。

## 文档

- [本轮实施方案 v0.4](docs/改版可行性方案-2026-09-27.md)
- [实际交付与验收记录](docs/IMPLEMENTATION_STATUS.md)
- [早期 MVP 方案](MVP方案.md)、[早期接口与验收参考](开发与验收.md)、[前期原型说明](原型说明.md)：保留历史背景；本轮范围与接入顺序以 v0.4 方案为准。
