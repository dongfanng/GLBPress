# Design

## Context

See `proposal.md` for motivation and reference design (`docs/design/workbench-ui-reference.jpeg`).

当前前端采用 React + Vite + Three.js + Radix UI 原语，样式按模块拆分在 `src/styles/` 下（`theme.css`、`layout.css`、`workbench.css`、`controls.css`、`viewport.css`、`responsive.css`，由 `src/styles/index.css` 统一引入）。`Viewport3D.tsx` 负责 WebGL 渲染、灯光、轨道控制与按需 RAF 循环管理，目前不包含任何地面参考网格。

关键约束：
- 不引入新的第三方 UI 或 3D 依赖，仅复用现有 Three.js 与 `lucide-react`。
- 保持 `src/worker/*`、`src/presets/compressionPresets.ts` 与 `src/lib/threejsGuide.ts` 行为不变，保留现有中文业务文案。
- 维持桌面端 `100vh` 无页面级纵向滚动、空态零连续 RAF 循环，以及移动端 `<= 960px` / `<= 640px` 响应式可用性。
- 现有测试 `tests/components/viewportUploadHitbox.test.ts` 校验空态引导卡片的点击热区与 DOM 结构（目前该测试引用了旧路径 `src/style.css`，需在实现阶段修正为 `src/styles/viewport.css` 并确保测试通过）。

## Goals / Non-Goals

**Goals:**
- 建立一套以 CSS Custom Properties 为核心的 Deep Tech Dark Mode + Emerald Tech Accent + Glassmorphism 设计令牌体系，覆盖顶栏、左右侧边栏、3D 视口与所有交互控件。
- 在 Three.js 场景中实现边缘平滑径向渐隐的透视 3D 地面网格，支持空态单帧静态渲染、加载模型后自适应贴底与缩放，以及右上角工具栏实时显隐切换。
- 精细化各区域组件视觉与交互反馈（2×2 快捷方案发光选中态、微渐变 Select、微动 Switch、荧光绿渐变 Slider、标签外置量化精度折叠项、双层磨砂发光空态引导卡片、微横线等宽指标表、翡翠渐变发光主 CTA）。
- 保证移动端窄屏在新增「网格」切换按钮后不发生工具栏挤压、换行错位或溢出。

**Non-Goals:**
- 不改变任何 GLB 压缩算法、预设参数数值或 Worker 协议。
- 不替换顶栏「Three.js 加载指南」功能为设计图中 AI 生成的「Three.js 3D 渲染器」占位文案，不修改 4 个快捷方案的既有业务名称。
- 不引入主题切换（浅色/深色切换）功能，仅提供统一深色科技主题。

## Decisions

### 1. 深灰黑科技感设计令牌体系（`src/styles/theme.css`）
- **决策**：集中重构 `:root` 视觉变量，建立清晰的暗色明度阶梯与微光层级：
  - 基底与面板：`--bg-canvas: #070A0D`、`--bg-panel: #0D1116`、`--bg-panel-elevated: rgba(20, 27, 34, 0.72)`
  - 控件表面与微渐变：`--bg-control: #141B22`、`--bg-control-gradient: linear-gradient(180deg, #19222B 0%, #12181F 100%)`、`--bg-surface-hover: #1C252F`
  - 翡翠强调与发光：`--primary: #10B981`、`--primary-bright: #1FE39B`、`--highlight: #34D399`、`--bg-surface-active: rgba(16, 185, 129, 0.14)`、`--glow-primary: 0 0 20px rgba(16, 185, 129, 0.28)`
  - 边框与分隔线：`--border-subtle: rgba(255, 255, 255, 0.08)`、`--border-hover: rgba(255, 255, 255, 0.16)`、`--border-active: rgba(52, 211, 153, 0.55)`
  - 视口环境光：`--bg-viewport: radial-gradient(circle at 50% 42%, rgba(16, 185, 129, 0.16) 0%, rgba(12, 24, 22, 0.55) 36%, #070A0D 82%)`
- **理由**：所有组件共享语义化 token，便于统一调整磨砂透明度、微光描边与对比度，避免色值硬编码散落在各 CSS 文件中。
- **替代方案**：使用 Tailwind utility classes 全面重写样式。由于现有样式架构已清晰拆分为 6 个语义 CSS 模块且有测试校验类名，延续并升级现有 CSS token 体系改造成本最低且可维护性最好。

### 2. 边缘径向渐隐的透视 3D 地面网格（Custom `ShaderMaterial` vs `GridHelper`）
- **决策**：在 `Viewport3D.tsx` 中创建一个自定义 `THREE.Mesh`（水平 `PlaneGeometry` + 自定义 `THREE.ShaderMaterial`，开启 `transparent: true`、`depthWrite: false`），在片元着色器中使用基于 `fwidth` 的屏幕空间抗锯齿程序化网格线，并结合到网格中心的径向距离做 `smoothstep` 平滑透明度淡出，同时对主轴线做轻微提亮。
- **理由**：
  - 原生 `THREE.GridHelper` 存在固定方形硬边界、无径向淡出、远距易闪烁锯齿等问题，无法还原设计图中柔和融入深黑背景的高级质感。
  - 程序化 Shader 不需要任何外部纹理图片，代码量小（约 40 行 GLSL），缩放任意尺寸时网格密度都可通过 `uCellSize` uniform 精确控制，且仅在 `render()` 时绘制一次，零额外 RAF 开销。
- **空态与模型加载态行为**：
  - 空态初始化相机采用对称俯视透视视角（如 `camera.position.set(0, 3.2, 6.8)`、`controls.target.set(0, 0, 0)`），默认显示地面网格并执行单帧渲染。
  - 加载模型后，依据 `box.min.y` 将网格平面置于模型底部（微降 `radius * 0.002` 防止共面 Z-fighting），按 `radius` 调整平面尺寸与 `uCellSize`（取 10 的幂级或规整步长），使不同量级的模型均有舒适的参考网格比例。
  - 卸载组件时显式 `dispose()` 网格的 `geometry` 与 `material`。

### 3. 视口工具栏「网格 | 线框」双段图标切换控件
- **决策**：将右上角原来的 `<label><Switch /> 线框</label>` 替换为磨砂玻璃分段按钮组（`role="group"`），包含「网格」（`Grid3X3` 图标）与「线框」（`Box` 或 `Layers` / `Boxes` 图标）两个独立 `<Button>`，通过 `aria-pressed` 与 `.selected` 样式类表达开关状态。
- **理由**：与设计图视觉完全一致，信息密度更紧凑，交互更直接（点击即切换），并自然支持键盘焦点与屏幕阅读器语义。
- **空态按需重绘**：当 `showGrid` 状态变化时，更新 `gridMesh.visible = showGrid` 并调用 `state.updateRendering()`，保证空态切换网格时即时重绘单帧而不启动连续循环。

### 4. 空态双层磨砂发光引导卡片
- **决策**：保持 `<div className="viewport-placeholder">`（`pointer-events: none`）包裹 `<button type="button" className="viewport-empty-card" onClick={openPicker}>`（`pointer-events: auto`）的 DOM 结构，在按钮内部新增 `.viewport-empty-inner` 容器承载内嵌发光虚线框、渐变微光上传图标方块与文案，外层 `.viewport-empty-card` 承载半透明磨砂玻璃背景、极细实线描边、阴影与悬浮微光反馈。
- **理由**：完美实现设计图的双层虚实嵌套质感，同时严格不破坏 `viewportUploadHitbox.test.ts` 对点击热区与语义标签的约束。

### 5. 左侧「量化精度」标签外置与控件细节对齐
- **决策**：在 `ControlPanel.tsx` 中将「量化精度」作为独立外置标签文字（与「几何算法」「纹理格式」同级），下方 `Collapsible` 触发器只显示当前 bit 摘要（如 `14/10/12 bit`）与右侧下拉箭头，外观与 `SelectTrigger` 统一。同时在标题栏「压缩设置」右侧（未显示「自定义」徽章时）可放置克制的装饰性设置图标（`SlidersHorizontal`，`aria-hidden="true"`）以对齐设计图视觉平衡，进入自定义态时仍显示「自定义」徽章。
- **理由**：统一左栏表单的垂直视觉韵律，同时保留现有折叠交互与自定义状态提示。

## Risks / Trade-offs

- **[Risk] 自定义 GLSL Shader 在部分低端 WebGL1 环境的 `fwidth` 兼容性** → **Mitigation**: Three.js 当前默认使用 WebGL2（原生支持 `fwidth`），且片元着色器中可做安全兜底（`max(fwidth(coord), 1e-4)`）避免除零；若需极简兼容，可确保着色器语法遵循 Three.js 标准注入规范并验证无控制台编译警告。
- **[Risk] 深灰黑底色下辅助文字或禁用态按钮对比度不足** → **Mitigation**: 次要文字使用 `#8D9EAD`~`#9FB0BE` 等高可读灰白色，禁用态按钮保留清晰边框与文字亮度（不低于 0.55 有效可读对比），并通过实际页面检查验证。
- **[Risk] 移动端（`<= 640px`）视口工具栏按钮增多后换行或遮挡空态卡片** → **Mitigation**: 在 `responsive.css` 中收紧 640px 以下工具栏内边距与间距，允许紧凑排布，并留足 `.viewport-placeholder` 顶部安全间距，避免与工具栏重叠。
- **[Risk] 现有测试 `tests/components/viewportUploadHitbox.test.ts` 读取已不存在的 `src/style.css`** → **Mitigation**: 在实施阶段将其更新为读取 `src/styles/viewport.css` 并验证所有单元测试与构建通过。
