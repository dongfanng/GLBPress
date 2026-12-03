# Proposal

## Why

顶栏右上角目前并列展示「复制 Three.js 指南」和「下载 .md」两个独立按钮，占用较多横向空间且视觉略显零散。将其合并为单个固定宽度的分体胶囊按钮（参考 fal.ai 分体按钮样式：左侧直接点击复制指南、中间清晰浅色竖线分隔、右侧直接点击下载 `.md`），既能紧凑整合两项核心能力，也能避免悬停展开引起左侧「本地处理」标识发生位移。

## What Changes

- 将顶栏右上角 Three.js 指南区域的双独立按钮合并为单个固定宽度的双区暗夜松绿分体胶囊按钮：
  - 左半主区域（稍亮暗色底）：显示 `Three.js 指南` 与复制图标，直接点击即将完整 Three.js 接入说明 Markdown 复制到剪贴板，并在 2 秒内展示成功/失败反馈态（如绿色对勾「已复制」或失败样式）。
  - 中间分隔：绘制清晰可见的浅色竖向分隔线，明确区分左右操作区。
  - 右半次区域（稍深暗色底）：固定常驻下载图标按钮，直接点击触发 `.md` 文档下载，不引入下拉菜单且悬停/交互时总宽固定，不推动左侧「本地处理」标识。

## Capabilities

### New Capabilities

### Modified Capabilities

- `compression-workbench`: 更新「顶栏右上角 Three.js 接入说明复制与下载」需求的交互形态，由双独立按钮合并为固定宽度的「左复制 + 浅色竖线 + 右下载」分体胶囊按钮。

## Impact

- Affected code: `src/App.tsx`, `src/style.css`
- No changes to `src/lib/threejsGuide.ts`, `src/docs/threejs-guide.md`, or existing unit tests.
