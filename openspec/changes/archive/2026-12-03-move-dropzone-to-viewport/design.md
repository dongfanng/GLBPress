# Design

## Context

此前文件上传框位于左侧配置栏顶部，占用约 130px 垂直空间，导致高级设置展开时更容易出现滚动条；同时中央 3D 视口仅展示静态文本占位。参见 [proposal.md](./proposal.md) 中的动机说明。

## Goals / Non-Goals

**Goals:**
- 释放左侧配置栏顶部空间，仅保留压缩预设与高级参数配置。
- 将上传与更换模型交互统一收口到中央 3D 视口，减少视觉冗余。
- 仅在检测到文件拖拽（`Files` 类型）时显示仿图一的居中毛玻璃拖拽浮层，避免常驻遮挡 3D 画布。

**Non-Goals:**
- 不支持多文件批量上传或非 `.glb`（如 `.gltf`/`.fbx`）格式解析。
- 不改变 Web Worker 压缩管线、预设参数或 Three.js 接入指南文档。

## Decisions

1. **窗口级文件拖拽检测 + 视口内放置**：
   - 在 `Viewport3D` 中监听 `window` 的 `dragenter`、`dragover`、`dragleave`、`drop`、`dragend`、`blur` 事件，并通过 `dataTransfer.types.includes('Files')` 过滤非文件拖拽，使用 `dragDepth` 计数避免子元素切换造成闪烁。
   - *备选方案*：仅监听 `viewport-shell` 的拖拽事件。放弃原因：用户从桌面拖入文件经过侧栏或顶栏时提前触发浮层，体验更连贯。
2. **仅拖拽时渲染毛玻璃浮层，常态保留轻量化入口**：
   - `Dropzone` 组件改为纯受控拖拽浮层，仅在 `dragging === true` 时挂载并应用 `backdrop-filter: blur(14px)` 与三卡错落图标动画。
   - 未拖拽时，无模型状态展示可点击的 `viewport-placeholder`，视口右上角工具栏常驻「上传模型 / 更换模型」按钮。
3. **图标与文案适配暗夜松绿主题**：
   - 使用 `lucide-react` 的 `Layers`、`Sparkles`、`Box` 组成三张错落倾斜的圆角渐变卡片，配色与 `#10B981`/`#34D399` 主色调协调。

## Risks / Trade-offs

- **嵌套元素 `dragleave` 误触发隐藏** → 使用 `dragDepth` 引用计数，并在 `drop`、`dragend`、`blur` 时统一归零复位。
- **拖拽浮层遮挡已有模型** → 仅在文件拖拽期间显示浮层且设置 `pointer-events: none`（drop 由视口容器统一接收），拖拽结束或取消后立即恢复 3D 交互。
