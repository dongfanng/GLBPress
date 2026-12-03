# Design

## Context

当前 `src/components/Viewport3D.tsx` 在 `!original && !dragging` 状态下渲染 `.viewport-placeholder`，并在 `src/style.css`（L1020-1038）中通过 `position: absolute; inset: 0; pointer-events: auto; cursor: pointer` 覆盖整个中央 3D 视口。虽然顶部 `.viewport-toolbar` 设置了 `z-index: 5`，但工具栏空白间隙及整片视口背景都会落入 `.viewport-placeholder` 的点击热区。动机详见 [proposal.md](./proposal.md) - Why。

## Goals / Non-Goals

**Goals:**
- 将空态居中的布局容器与可交互的点击触发器分离，确保点击热区严格等于可见卡片边界。
- 保持语义化与键盘无障碍支持（原生 `<button type="button">` 取代 `<div role="button" tabIndex={0}>`）。
- 视觉上契合「暗夜松绿 Studio」深色主题，在径向渐变视口背景上提供克制但明确的卡片边界与悬浮反馈。

**Non-Goals:**
- 不改动 `window` 级文件拖拽检测（`dragDepth` 引用计数）及 `<section className="viewport-shell" onDrop={handleViewportDrop}>` 的全视口放置逻辑。
- 不改变 `Dropzone` 毛玻璃拖拽浮层或右上角「上传模型 / 更换模型」按钮的行为与样式。

## Decisions

1. **外层居中容器透传指针事件 + 内层原生 `<button>` 承载卡片热区**：
   - 保留 `.viewport-placeholder` 作为 `position: absolute; inset: 0; display: grid/flex; place-items: center; pointer-events: none` 的纯布局层，使卡片以外的深色画布完全透传点击（不触发 `openPicker`，且鼠标恢复默认箭头）。
   - 内层使用原生 `<button type="button" className="viewport-empty-card" onClick={openPicker}>`（`pointer-events: auto`）包裹上传图标、主标题与副标题。原生 `<button>` 自带焦点管理与 `Enter`/`Space` 激活，无需手写 `onKeyDown`。
   - *备选方案*：直接将 `.viewport-placeholder` 改为 `top: 50%; left: 50%; transform: translate(-50%, -50%)` 绝对居中。相比外层 `inset: 0; pointer-events: none` + flex 居中，`translate(-50%, -50%)` 在奇数像素宽高下偶发亚像素文字模糊，因此采用外层 flex 居中更为稳妥。
2. **紧凑虚线/细边框卡片视觉与暗夜松绿配色对齐**：
   - 卡片采用半透明深色底（如 `rgba(21, 29, 27, 0.72)`）搭配柔和虚线或细实线边框（常态 `#2A3B37` / `rgba(138, 163, 155, 0.28)`，悬浮态过渡至 `#10B981` / `rgba(52, 211, 153, 0.55)` 并微提亮背景与图标徽标），圆角 `12px`、紧凑内边距（约 `22px 32px`），既明确框定可点范围，又不像传统笨重表单框那样破坏 Studio 画布的呼吸感。
   - *备选方案*：实心高饱和主色大按钮。放弃原因：未上传模型时右侧已有主色「开始压缩」禁用态与左侧预设高亮，中央使用沉稳深色描边卡片 + 局部松绿图标点缀层次更均衡。

## Risks / Trade-offs

- **卡片过小导致用户首次寻找上传入口变慢** → 通过适度内边距（宽度约 `280px–340px`）、顶部圆形松绿底上传图标与清晰的虚线/细边框提供足够显著的视觉锚点，同时保留全视口拖拽与右上角「上传模型」双通道。
- **指针透传后在空态画布拖拽左键触发空的 `OrbitControls` 旋转** → 空场景下 `OrbitControls` 旋转无可见物体且无副作用，加载模型后会自动重置相机包围盒构图（`Viewport3D.tsx` L383-394），不会影响后续预览视角。
