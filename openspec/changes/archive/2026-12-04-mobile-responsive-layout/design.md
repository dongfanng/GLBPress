# Design

## Context

参见 [proposal.md](proposal.md) 中的动机与目标。当前 [src/style.css](../../../../src/style.css) 采用固定三栏 CSS Grid（`280px minmax(0, 1fr) 280px`）与 `100vh` 锁定根容器。现有 [src/components/Viewport3D.tsx](../../../../src/components/Viewport3D.tsx) 已对 `.viewport-canvas` 容器挂载 `ResizeObserver`，能够在容器宽高变化时自动更新 Three.js 渲染器与相机宽高比。

## Goals / Non-Goals

**Goals:**
- 仅通过 [src/style.css](../../../../src/style.css) 媒体查询完成手机端与窄屏适配，零 TSX/JS 改动。
- 保证桌面端宽屏布局与视觉行为完全不变。
- 在窄屏下呈现清晰、可完整操作的单列纵向流程：**3D 视口 → 压缩结果与操作 → 压缩设置**。

**Non-Goals:**
- 不为移动端设计独立的 Tab 切换、底部抽屉或手势导航组件。
- 不修改现有业务组件 DOM 结构、压缩逻辑或 Three.js 交互逻辑。

## Decisions

### 1. 断点划分：`960px`（布局降级）+ `640px`（顶栏与视口紧凑化）
- **选择**：
  - `@media (max-width: 960px)`：触发单列纵向堆叠布局。
  - `@media (max-width: 640px)`：进一步收紧顶栏、视口工具栏与空态卡片间距，隐藏非核心顶栏文案（`.header-note`、`.header-file`）。
- **理由**：三栏模式下两侧固定宽合计 `560px`，在 `960px` 以下中间 3D 视口剩余宽度不足 `400px`，容易挤压工具栏与空态卡片；在 `960px` 切单列既覆盖全部手机，也兼顾竖屏平板与半屏桌面窗口，同时保证桌面宽屏（`>= 1024px` / `>= 1280px`）不受影响。
- **备选方案**：仅在 `768px` 切换会导致 `768px–960px` 区间 3D 视口过窄；在 `1024px` 切换则可能影响小屏笔记本横屏体验。

### 2. 单列重排方式：CSS `order` 调整视觉顺序（含主操作按钮首屏提权）
- **选择**：在 `@media (max-width: 960px)` 下将 `.workspace` 改为 `grid-template-columns: minmax(0, 1fr)`，并通过 `order` 指定工作台三区顺序：
  - `.viewport-shell { order: 1; }`
  - `.metrics { order: 2; }`
  - `.left-panel { order: 3; }`
  同时在 `.metrics`（本身为纵向 flex 容器）内部通过 `order` 重排子元素：
  - `.metrics > h2 { order: 1; }`
  - `.metrics > .status-card { order: 2; }`
  - `.metrics > .error { order: 3; }`
  - `.metrics > .actions { order: 4; grid-template-columns: repeat(2, minmax(0, 1fr)); }`
  - `.metrics > .metrics-title, .metrics > .metric-row { order: 5; }`
- **理由**：无需调整 `App.tsx` / `MetricsPanel.tsx` JSX 结构或引入移动端默认折叠状态，即可让手机首屏直接展示「3D 视口 + 压缩状态卡片 + 双列并排的开始压缩 / 下载 GLB 按钮」，同时保留「模型数据」直接展开可见，压缩完成后无需额外点击即可查看体积变化。
- **备选方案**：移动端默认折叠「模型数据」或「压缩设置」需在 TSX 中维护响应断点的默认折叠态并区分桌面端展开行为，维护成本更高且增加压缩后查看指标的点击步骤。

### 3. 移动端 3D 视口高度与滚动策略
- **选择**：
  - 根容器 `.app` 在 `<= 960px` 下改为 `height: auto; min-height: 100dvh; width: 100%; overflow: visible;`（配合 `html, body, #root { height: auto; min-height: 100%; }`），解除页面级纵向滚动锁定。
  - `.viewport-shell` 设置 `height: clamp(280px, 44svh, 420px);`，避免视口占满整屏导致用户在画布内手势被 `OrbitControls` 捕获而难以向下滑动页面。
  - `.left-panel` 与 `.metrics` 移除局部滚动限制（`overflow: visible; scrollbar-gutter: auto;`），并将桌面端的左右分隔线切换为上分隔线（`border-top: 1px solid var(--border-subtle)`）。

### 4. 窄屏顶栏与视口浮层防溢出
- **选择**：
  - `<= 640px` 下隐藏 `.header-note` 与 `.header-file`（文件名与体积在下方压缩结果区与状态区已有呈现），收紧 `.topbar` 的 `padding: 0 12px; gap: 10px;`，适当缩小 `.header-guide-copy` 的 `min-width` 避免在 320px–360px 屏下撑破顶栏。
  - `.viewport-toolbar` 在窄屏下启用 `flex-wrap: wrap; gap: 8px; margin: 12px;`；`.viewport-empty-card` 将 `min-width: 280px` 改为 `min-width: 0; width: min(100%, 340px); padding: 20px;`，确保任意小屏宽度下居中且不溢出。

## Risks / Trade-offs

- **[Risk] 移动端单指在 3D 画布区域上下拖动会被 `OrbitControls` 识别为旋转模型，无法滚动页面** → **Mitigation**：将 `.viewport-shell` 高度限制在 `clamp(280px, 44svh, 420px)`，确保首屏下方始终露出压缩结果区，用户可在视口外自然上下滑动页面。
- **[Risk] CSS `order` 改变视觉顺序后，桌面外接键盘 Tab 焦点顺序仍遵循 DOM 顺序（设置 → 视口 → 结果）** → **Mitigation**：该断点主要面向触屏手机端且项目以极小代价适配为前提，可接受此权衡；桌面端（`> 960px`）视觉与 DOM 顺序完全一致。
- **[Risk] `style.css` 中部分选择器存在多处重复定义（如 `.left-panel`、`.viewport-toolbar`）** → **Mitigation**：将响应式 `@media` 规则统一追加至 [src/style.css](../../../../src/style.css) 文件末尾，确保层叠优先级稳定覆盖桌面端基础规则。
