# Tasks

## 1. 响应式单列堆叠与模块重排

- [x] 1.1 在 `src/style.css` 末尾新增 `@media (max-width: 960px)` 规则：解锁根容器纵向滚动（`html, body, #root` 与 `.app`）、将 `.workspace` 改为单列 `minmax(0, 1fr)`、通过 CSS `order` 按「3D 视口（`order: 1`）→ 压缩结果与操作（`order: 2`）→ 压缩设置（`order: 3`）」重排，并为 `.viewport-shell` 设置 `height: clamp(280px, 44svh, 420px)`、重置 `.left-panel` / `.metrics` 的局部滚动与上分隔线样式；在 `390px` 与 `768px` 视口下验证三区按目标顺序完整展示且无重叠或横向溢出
- [x] 1.2 在 `src/style.css` 的 `@media (max-width: 960px)` 规则中，通过 flex `order` 将 `.metrics` 内的 `.actions` 提至 `.status-card` / `.error` 下方、`.metrics-title` 与 `.metric-row` 上方，并将 `.actions` 调整为双列并排（`grid-template-columns: repeat(2, minmax(0, 1fr))`）；在 `390×844` 视口下验证「开始压缩 / 下载 GLB」双按钮直接呈现在首屏内且无遮挡或溢出

## 2. 移动端顶栏与视口内控件紧凑化

- [x] 2.1 在 `src/style.css` 新增 `@media (max-width: 640px)` 规则：收紧 `.topbar` 内边距与间距并隐藏 `.header-note` 与 `.header-file`，微调 `.header-guide-copy` 最小宽度；同时调整 `.viewport-toolbar` 换行与间距、将 `.viewport-empty-card` 约束为 `min-width: 0; width: min(100%, 340px);` 并适当收紧内边距；在 `360px` 与 `390px` 视口下验证顶栏单行不溢出且视口工具栏与空态卡片均不越界

## 3. 构建与多断点回归验证

- [x] 3.1 运行 `npm test` 与 `npm run build` 验证无测试回归与构建错误，并在桌面宽屏（`1280px`）与移动端（`375px` / `390px`）视口下核对桌面一屏三栏无纵向滚动与手机端单列流畅滚动、主操作按钮首屏可见均符合规格要求
