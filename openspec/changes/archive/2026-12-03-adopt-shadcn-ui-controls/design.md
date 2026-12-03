# 技术设计（Design）

## Context

动机与范围见 `proposal.md`。`refine-workbench-ui-theme` 已归档落地了 `100vh` 满屏零滚动桌面布局与「暗夜松绿 Studio（方案 C）」配色；本设计仅聚焦在不破坏既有布局与压缩逻辑的前提下，用按需精简的 shadcn/ui 组件与 `lucide-react` 图标替换原生表单和手写控件样式。

## Goals / Non-Goals

**Goals：**
- 仅引入 8 个工作台实际使用的 shadcn/ui 组件，避免无关样板代码膨胀。
- 将暗夜松绿 Studio 色板直接映射到 shadcn/ui + Tailwind CSS v4 `@theme inline` 语义变量，所有组件统一受控。
- 保证 `Select` 浮层通过 Radix Portal 渲染至 `document.body`，避免被左栏 `overflow-y-auto` 或根容器 `overflow-hidden` 裁切。

**Non-Goals：**
- 不改动 Web Worker 压缩引擎、预设参数、3D 渲染管线或导出逻辑。
- 不改变已确认的桌面端 `44px` 顶栏 + 三栏满屏零滚动结构。
- 不引入未使用的 shadcn/ui 组件（如 Dialog、DataTable、Calendar、Toast 等）。

## Decisions

### 1. 精简 8 组件清单与替换映射
- `Button` (`src/components/ui/button.tsx`) → 替换顶栏/右侧主次按钮与视口 `原模型`/`压缩后` 切换按钮。
- `Select` (`src/components/ui/select.tsx`) → 替换 `ControlPanel` 中的几何算法、纹理格式、最大纹理尺寸 3 个原生 `<select>`。
- `Slider` (`src/components/ui/slider.tsx`) → 替换 `ControlPanel` 中的保留比例与纹理质量 2 个原生 `<input type="range">`。
- `Switch` (`src/components/ui/switch.tsx`) → 替换 `ControlPanel` 的「启用网格减面」与 `Viewport3D` 的「线框」原生 checkbox。
- `Collapsible` (`src/components/ui/collapsible.tsx`) → 替换 `ControlPanel` 的原生 `<details>` 高级设置折叠区。
- `Progress` (`src/components/ui/progress.tsx`) → 替换 `MetricsPanel` 手写进度条。
- `Badge` (`src/components/ui/badge.tsx`) → 替换 `已自定义`、大文件提示与状态徽标。
- `Separator` (`src/components/ui/separator.tsx`) → 替换各面板内 1px 分割线。
- 图标统一使用 `lucide-react`（如 `Upload`、`Download`、`Play`、`Square`、`ChevronDown`、`Box`、`Grid3x3`、`FileBox`）。

### 2. shadcn/ui + Tailwind CSS v4 暗夜松绿主题映射
在 `src/style.css` 中声明 `color-scheme: dark` 与 `@theme inline` 映射：
- `--background: #0F1413` / `--foreground: #ECFDF5`
- `--card: #151D1B` / `--card-foreground: #ECFDF5`
- `--popover: #151D1B` / `--popover-foreground: #ECFDF5`
- `--primary: #10B981` / `--primary-foreground: #052E16`
- `--secondary: #151D1B` / `--secondary-foreground: #ECFDF5`
- `--muted: #1A2422` / `--muted-foreground: #8AA39B`
- `--accent: #1E2926` / `--accent-foreground: #ECFDF5`
- `--border: #24312E` / `--input: #24312E` / `--ring: #10B981`
- `--destructive: #F87171`

### 3. 路径别名与构建配置
- 在 `tsconfig.json` 中配置 `"baseUrl": "."` 与 `"paths": { "@/*": ["./src/*"] }`，并在 `vite.config.ts` 的 `resolve.alias` 中同步配置 `'@': path.resolve(__dirname, './src')`，确保 Vite 开发、构建与 Vitest 均可解析 `@/components/ui/*` 与 `@/lib/utils`。

## Risks / Trade-offs

- **[Radix `Select` 浮层层级与 3D 视口工具栏重叠]** → 缓解措施：`SelectContent` 显式设置 `z-50` 且通过 Portal 挂载到 `document.body`，保证始终浮于 3D 视口与悬浮工具栏之上。
- **[Tailwind v4 与 shadcn/ui 变量语法差异]** → 缓解措施：使用 Tailwind v4 原生 `@theme inline` 将 `--color-*` 绑定到上述 CSS 变量，无需退回 Tailwind v3 配置文件，并通过 `npm run build` 与浏览器实测校验样式渲染。
