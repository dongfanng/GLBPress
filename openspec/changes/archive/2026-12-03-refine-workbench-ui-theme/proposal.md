# 变更提案（Proposal）

## Why

当前工作台界面存在明显的营销展示区冗余（顶部大型 Hero 标题、`WORKSPACE / 01`、`3D 工作台 / COMPRESS`、底部 Footer 以及面板内多层装饰性标题），占用了过多纵向空间并导致桌面端出现纵向滚动条；同时，外围浅米白卡片与中央深黑 3D 视口之间存在强烈明暗割裂感。需要将界面收束为极简、满屏零滚动的桌面端 3D 工具工作台，并统一为「暗夜松绿 Studio（方案 C）」深色一体视觉主题。

## What Changes

- 移除顶部 Hero 宣传区、底部 Footer、外层大边距卡片容器及各面板内的冗余装饰文案与步骤编号（如 `WORKSPACE / 01`、`让模型更轻，细节依旧。`、`3D 工作台 / COMPRESS`、`为更轻盈的 3D 体验而设计` 等）。
- 重构页面为极简桌面端一屏满幅布局：采用 `44px` 极细顶栏 + 三栏满屏工作台（左栏固定宽、中间 3D 视口自适应占满、右栏固定宽），页面根容器锁定 `100vh`（`h-screen overflow-hidden`）杜绝外层纵向滚动；移除移动端窄屏响应式降级，仅适配桌面端宽屏。
- 全面切换为「暗夜松绿 Studio（方案 C）」深色一体主题配色：面板 `#0F1413`、控件 `#151D1B`、边框 `#24312E`、主文字 `#ECFDF5`、主强调色 `#10B981`、压缩率与状态高亮 `#34D399`。
- 将 3D 视口背景从纯黑 `#101720` 调整为透明 Canvas 透出暗夜松绿径向渐变（`#1E2926 -> #0F1514`），消除视口与工具面板的视觉割裂，并统一视口工具栏与线框高亮风格。

## Capabilities

### New Capabilities
<!-- 无新增独立能力，本次变更聚焦于既有工作台与 3D 视口界面的极简化与主题统一。 -->

### Modified Capabilities
- `compression-workbench`：新增桌面端满屏零纵向滚动布局要求、移除冗余营销文案，并规定「暗夜松绿 Studio」统一主题色板。
- `glb-3d-preview`：同步 3D 视口采用与暗夜松绿工作台融为一体的径向渐变背景（`#1E2926 -> #0F1514`）及对应深色工具栏视觉风格。

## Impact

- **受影响文件**：`src/App.tsx`、`src/style.css`、`src/components/Dropzone.tsx`、`src/components/ControlPanel.tsx`、`src/components/MetricsPanel.tsx`、`src/components/Viewport3D.tsx`。
- **兼容范围**：不改动 Web Worker 压缩引擎、WASM 托管、压缩预设算法及导出文件行为；仅重构前端布局、文案与视觉主题，且面向桌面端浏览器（`>= 1280px`）。
