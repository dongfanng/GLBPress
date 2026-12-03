# 变更提案（Proposal）

## Why

`refine-workbench-ui-theme` 已将工作台收束为极简桌面端满屏「暗夜松绿 Studio」深色界面，但当前基础交互控件仍依赖浏览器原生 `<select>`、`<input type="range">`、`<input type="checkbox">`、`<details>` 与手写 CSS，在深色主题下下拉浮层、滑块轨道与焦点态不够精致可控。引入按需精简的 **shadcn/ui** 基础组件与 `lucide-react` 图标，可在不改变现有布局和压缩逻辑的前提下显著提升界面美观度与跨浏览器样式一致性。

## What Changes

- 配置 `@/* -> ./src/*` 路径别名与 `src/lib/utils.ts`（`cn` 工具函数），在 `src/components/ui/` 下按需引入 8 个 shadcn/ui 基础组件：`Button`、`Select`、`Slider`、`Switch`、`Collapsible`、`Progress`、`Badge`、`Separator`。
- 引入 `lucide-react` 图标替换字符符号，统一顶栏、上传区、视口工具栏与操作按钮的视觉细节。
- 在 `src/style.css` 中将既有「暗夜松绿 Studio（方案 C）」色板映射到 shadcn/ui 标准语义 Token（`--background`、`--card`、`--popover`、`--border`、`--foreground`、`--primary`、`--muted-foreground` 等），使全部组件开箱即符合暗夜松绿深色主题。
- 将 `ControlPanel`、`Dropzone`、`MetricsPanel` 与 `Viewport3D` 工具栏中的原生表单、折叠块与进度条替换为对应的 shadcn/ui 组件。

## Capabilities

### New Capabilities
<!-- 无新增独立能力，本次变更聚焦于工作台交互控件的组件化与样式可控性升级。 -->

### Modified Capabilities
- `compression-workbench`：补充自定义深色交互控件一致性要求，确保下拉选择、滑块、开关、折叠区与进度条在不同桌面浏览器下呈现统一的暗夜松绿视觉风格与无障碍键盘交互。

## Impact

- **新增依赖**：`lucide-react`、`clsx`、`tailwind-merge`、`class-variance-authority` 及 8 个组件所需的 `@radix-ui/react-*` 原语包。
- **受影响文件**：`tsconfig.json`、`vite.config.ts`、`src/style.css`、`src/lib/utils.ts`、`src/components/ui/*`、`src/App.tsx`、`src/components/Dropzone.tsx`、`src/components/ControlPanel.tsx`、`src/components/MetricsPanel.tsx`、`src/components/Viewport3D.tsx`。
- **兼容范围**：不改动 Web Worker 压缩管线、WASM 托管、压缩预设参数及桌面端一屏零滚动布局契约。
