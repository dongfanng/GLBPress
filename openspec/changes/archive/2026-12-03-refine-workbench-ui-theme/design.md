# 技术设计（Design）

## Context

动机与改造范围见 `proposal.md`。当前已归档的 `web-glb-compressor` 已实现完整的 Worker 压缩引擎、3D 视口和工作台逻辑，但界面样式（[App.tsx](file:///e:/GitCodeLibrary/GLBPress/src/App.tsx)、[style.css](file:///e:/GitCodeLibrary/GLBPress/src/style.css)、[Viewport3D.tsx](file:///e:/GitCodeLibrary/GLBPress/src/components/Viewport3D.tsx)）采用了浅色外框 + Hero 标题区 + Footer + 纯黑 3D 视口结构，造成桌面端纵向滚动与视觉割裂。

## Goals / Non-Goals

**Goals：**
- 将整页重构为 `100vh` 满屏无纵向滚动的极简桌面端工具界面（`44px` 顶栏 + 三栏工作台）。
- 彻底清理冗余营销文案（Hero、Footer、装饰编号与重复副标题），把空间还给 3D 视口与核心参数。
- 通过 CSS 变量统一落地「暗夜松绿 Studio（方案 C）」深色色板，并让 3D 视口采用透明 Canvas 透出径向渐变背景。

**Non-Goals：**
- 不修改任何 Web Worker 压缩管线、WASM 加载、预设压缩参数或文件导出逻辑。
- 不适配手机端、平板竖屏等窄屏布局（移除原有的 `@media(max-width:1100px)` 与 `@media(max-width:700px)` 堆叠降级）。
- 不新增多主题切换器，当前固定采用方案 C 暗夜松绿主题。

## Decisions

### 1. 一屏满幅 Flex/Grid 桌面端壳层
- **方案**：
  - 根容器 `.app` 设置 `height: 100vh; width: 100vw; overflow: hidden; display: flex; flex-direction: column;`。
  - `.topbar` 压缩为 `height: 44px; flex-shrink: 0;`，仅展示 `GLBPress` 极简标识、当前已加载文件名/体积摘要，以及右侧状态指示（如 `本地处理`）。
  - 主体 `.workspace` 设置 `flex: 1; min-height: 0; display: grid; grid-template-columns: 280px minmax(0, 1fr) 280px;`，移除外层 `max-width`、`padding`、`border-radius` 与大阴影。
  - 左栏 `.left-panel` 设置 `overflow-y: auto; min-height: 0;`，常态下无需滚动；仅在展开「高级设置」时左栏内部平滑滚动，绝不触发整页滚动。
  - 右栏 `.metrics` 采用 `display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;`，顶部紧凑展示单行状态条与等宽数据表（`font-variant-numeric: tabular-nums`），底部固定 `开始压缩` / `下载 GLB` 按钮。
  - 上传文件后，`Dropzone` 自动从虚线大框收敛为紧凑的当前文件卡片（支持点击或拖拽直接替换模型），节省纵向空间。

### 2. 暗夜松绿 Studio（方案 C）语义色板变量
- **方案**：在 `src/style.css` `:root` 中集中定义语义变量，避免分散硬编码：
  - `--bg-panel: #0F1413`（顶栏与左右面板底色）
  - `--bg-control: #151D1B`（卡片、输入框、次按钮底色）
  - `--bg-viewport: radial-gradient(circle at 50% 45%, #1E2926 0%, #0F1514 100%)`（3D 视口背景）
  - `--border-subtle: #24312E`（1px 分割线与控件边框）
  - `--text-primary: #ECFDF5`（主文字）
  - `--text-muted: #8AA39B`（标签与次要提示）
  - `--accent: #10B981` / `--accent-fg: #052E16`（主按钮、激活预设、视口选中态）
  - `--highlight: #34D399`（压缩率下降、完成态圆点与进度条）
  - `--danger: #F87171` / `--warning: #FBBF24`（错误与超大文件提示）

### 3. 3D 视口透明 Canvas 融合背景
- **方案**：在 `src/components/Viewport3D.tsx` 中将 `WebGLRenderer` 初始化改为 `new THREE.WebGLRenderer({ antialias: true, alpha: true })` 且不设置 `scene.background`（保持 `null`），由外层 `.viewport-shell` 提供 CSS 径向渐变背景 `radial-gradient(circle at 50% 45%, #1E2926 0%, #0F1514 100%)`。
- **备选方案**：在 Three.js 内部使用渐变 Shader / 背景贴图。CSS 透明透出方案零 GPU 开销、缩放无拉伸且与周边 CSS 色板严格一致，故采用透明 Canvas 方案。

## Risks / Trade-offs

- **[透明 WebGL Canvas 在极少数浏览器上的合成透明度差异]** → 缓解措施：显式调用 `renderer.setClearColor(0x000000, 0)`，确保背景完全透明由 `.viewport-shell` 承载渐变。
- **[在 1280×720 等较矮桌面屏幕下，左栏默认未展开高级设置时可能接近边界]** → 缓解措施：收紧左侧上传卡片与 3 档预设的垂直间距，并在 `.left-panel` 保留 `overflow-y: auto` 兜底，保证即使在 720px 高度下也不会出现整页纵向滚动或按钮被裁切。
