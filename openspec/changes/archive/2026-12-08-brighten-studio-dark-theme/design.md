# Design

## Context

动机见 `proposal.md`。当前样式系统集中在 `src/style.css` 的 `:root` CSS 变量中，同时在组件样式规则里散落了二十余处硬编码的近黑色十六进制与 `rgba` 色值（例如 `#0f1816dd`、`#111816`、`#121917`、`#526b62`、`rgba(15,24,22,.62)` 等）。3D 视口在 `src/components/Viewport3D.tsx` 中使用 `THREE.WebGLRenderer({ antialias: true, alpha: true })` 叠加 CSS 径向渐变背景，场景灯光目前仅由一盏 `HemisphereLight(0xffffff, 0x46536a, 2)` 与一盏位于 `(5, 8, 6)` 的 `DirectionalLight(0xffffff, 2.5)` 组成。

## Goals / Non-Goals

**Goals:**
- 在不改变页面布局结构与「暗夜松绿 Studio」深色风格定位的前提下，建立明度阶梯清晰的柔和深灰绿表面层级（面板 → 控件 → 悬停/浮层 → 边框）。
- 将 `src/style.css` 中散落的硬编码暗色底色与边框收敛到语义化 CSS 变量，避免局部元素残留过暗色块。
- 同步提亮 3D 视口背景渐变与场景背侧补光，保证空态卡片与 3D 模型暗部均通透易读。

**Non-Goals:**
- 不引入浅色模式或主题切换开关（本变更聚焦提亮现有统一深色主题）。
- 不调整 Tailwind/shadcn 组件结构、响应式断点或 GLB 压缩业务逻辑。
- 不引入外部 HDR/PMREM 环境贴图资源，保持零额外网络加载与轻量化渲染。

## Decisions

### 1. 柔和深灰绿（Soft Dark Studio）明度阶梯设计

在保持低饱和度松绿灰基调与 `#10B981` / `#34D399` 品牌强调色不变的前提下，将各层表面明度整体上移约 5–9% 并拉开相邻层级间距：

| 语义角色 | CSS 变量 | 调整前 | 调整后 | 说明 |
| --- | --- | --- | --- | --- |
| 面板主底色 | `--bg-panel` / `--background` | `#0F1413` | `#18211F` | 去除近纯黑沉闷感 |
| 控件与卡片底色 | `--bg-control` / `--card` / `--popover` / `--secondary` | `#151D1B` | `#212D2A` | 与面板底色形成清晰层次 |
| 次级/柔和表面 | `--muted` / `--accent` | `#1A2422` / `#1E2926` | `#283733` | 统一次级容器与滑轨/开关底色 |
| 悬停表面（新增） | `--bg-surface-hover` | 硬编码 `#192421` / `#1a2623` / `#202f2b` | `#2B3B37` | 替代多处散落硬编码 |
| 激活高亮表面（新增） | `--bg-surface-active` | 硬编码 `#123128` / `#173a2d` | `#1E463A` | 选中模板/下拉项底色更通透 |
| 常规细边框 | `--border-subtle` / `--border` / `--input` | `#24312E` | `#354843` | 提升面板与输入控件边界清晰度 |
| 悬停边框（新增） | `--border-hover` | 硬编码 `#3b5b50` / `#426055` | `#4B6A61` | 交互反馈更明确 |
| 主文字 | `--text-primary` / `--foreground` | `#ECFDF5` | `#F0FDF7` | 保持高对比清晰度 |
| 次要文字 | `--text-muted` / `--muted-foreground` | `#8AA39B` | `#A7C0B8` | 在 `#18211F`/`#212D2A` 上达到 WCAG AA+ |
| 3D 视口背景 | `--bg-viewport` | `#1E2926 -> #0F1514` | `radial-gradient(circle at 50% 45%, #2D3D39 0%, #1C2724 100%)` | 中心更亮，边缘自然衔接面板 |

- **备选方案**：仅调亮 `--bg-viewport` 而不动左右面板。未采用原因：左右面板仍维持 `#0F1413` 会造成中间偏亮、两侧发黑的割裂感，且左栏次级文字（如 `#526b62`）依然难以阅读。

### 2. 收敛散落的硬编码暗色值并提升弱态可读性

- 将视口悬浮工具栏（`.viewport-toolbar` / `.viewport-replace-btn`）、空态引导卡片（`.viewport-empty-card`）、拖拽浮层（`.viewport-dropzone`）、Toast/Notice 浮层（`.viewport-toast` / `.viewport-notice`）的半透明底色整体上调至 `rgba(24, 33, 31, ...)` / `rgba(30, 42, 39, ...)` 色系，与新面板色阶一致。
- 将次级低对比度硬编码文字（如 `src/style.css` 第 353 行 `#526b62`）替换为 `var(--text-muted)`；将 `.viewport-empty-subtitle` 透明度从 `0.82` 提升至 `0.92`；将 `button:disabled` 透明度从 `0.4` 提升至 `0.52`，确保未上传模型时的操作按钮与辅助文案清晰可辨。

### 3. 3D 视口均衡三点式基础照明

- 保持 `renderer.outputColorSpace = THREE.SRGBColorSpace`，不引入额外 ToneMapping 以避免改变 PBR 材质原本色彩预期。
- 调整 `HemisphereLight` 为 `new THREE.HemisphereLight(0xffffff, 0x6b7f7b, 2.2)`，使底部环境反射与更亮的深灰绿视口协调。
- 主方向光微调为 `DirectionalLight(0xffffff, 2.4)` 位于 `(5, 8, 6)`，并新增一盏背侧柔和补光 `DirectionalLight(0xdff5ee, 1.1)` 位于 `(-5, 3, -4)`，消除模型背光面死黑，增强轮廓立体感。
- **备选方案**：引入 `RoomEnvironment` + `PMREMGenerator`。未采用原因：会显著改变高金属度模型的反射观感并增加初始化开销，本变更只需柔和补光改善暗部可读性。

## Risks / Trade-offs

- [高亮度/自发光模型在补光略增后可能局部偏亮] → 控制主光从 `2.5` 微调至 `2.4`，背侧补光强度限制在 `1.1`，总正面照度变化温和，仅显著抬升背光暗部。
- [部分控件背景提亮后与 `#10B981` 主按钮的对比层次可能减弱] → 面板底色控制在 `#18211F`、控件控制在 `#212D2A`，与 `#10B981` 保持足够明度与饱和度落差，并保留 `#052E16` 深色按钮前景色以确保可读性。
