# Design

## Context

当前工作台顶栏位于 [App.tsx](file:///e:/GitCodeLibrary/GLBPress/src/App.tsx) 的 `<header className="topbar">` 中，高度固定为 `44px`，右侧仅有「本地处理」状态指示（`.header-note`）。工作台采用暗夜松绿 Studio 深色主题，并已有可复用的 `Button` 组件与 `lucide-react` 图标。变更动机见 `proposal.md`。

## Goals / Non-Goals

**Goals:**
- 在顶栏右上角以最简洁、零弹窗/零下拉菜单的形态提供 Three.js 接入指南 Markdown 的「复制」与「下载 `.md`」能力。
- 维护单一来源（Single Source of Truth）的静态完整 Markdown 文档，覆盖 GLB 扩展检测脚本、全部 GLBPress 输出扩展与 Three.js 加载配置。
- 确保复制与下载产出的文本完全一致，且不破坏现有 `44px` 顶栏高度、`100vh` 无纵向滚动布局与暗夜松绿视觉风格。

**Non-Goals:**
- 不根据当前压缩预设或参数动态拼接文档（用户单次会话可能处理多种不同压缩格式的模型，静态完整版 + 检测脚本更通用）。
- 不提供下拉菜单、预览弹窗、下载区重复入口或压缩完成后的高亮引导。
- 不在前端打包或分发 Draco / Basis 解码器二进制供用户下载。

## Decisions

### 1. 静态 Markdown 单一来源模块
- **选择**: 新建独立模块 `src/lib/threejsGuide.ts`，导出固定常量 `THREEJS_GUIDE_FILENAME = 'glbpress-threejs-guide.md'` 与 `THREEJS_GUIDE_MARKDOWN` 字符串（或通过 Vite `?raw` 导入独立的 `.md` 资源文件并在 `src/lib/threejsGuide.ts` 中统一封装导出）。
- **权衡**: 采用独立 `.md` 文件 + `?raw` 导入（例如 `src/docs/threejs-guide.md?raw`）相比在 TS 字符串模板中拼接更易于阅读、审校与维护代码块反引号，且打包后无额外运行时请求。
- **备选**: 运行时 `fetch('/docs/...')` 加载静态文件。放弃原因：会引入异步加载失败状态与额外网络请求，违背工作台纯本地即时响应的体验。

### 2. 顶栏右上角紧凑双按钮交互
- **选择**: 在 `.topbar` 右侧保留「本地处理」状态提示，并在其旁放置一个紧凑的 `.header-guide` 操作组：
  - 主按钮：「复制 Three.js 指南」（带 `Copy` / `Check` 图标），点击后写入剪贴板并切换为「已复制」反馈 `2000ms`。
  - 次按钮：「下载 `.md`」（带 `Download` 图标，或紧凑文字/图标按钮配 `title` 与 `aria-label`），点击后通过 `Blob` (`text/markdown;charset=utf-8`) + `URL.createObjectURL` 触发下载并延迟回收 URL。
- **权衡**: 复用现有 `Button`（`secondary` 变体）并设置紧凑高度（如 `26px`-`28px`）以适配 `44px` 顶栏，不引入新组件库依赖。
- **剪贴板兼容**: 优先使用 `navigator.clipboard.writeText`，若在非安全上下文或受限环境下失败，回退至隐藏 `textarea` + `document.execCommand('copy')`，均失败时给出短暂失败文案反馈。

### 3. 指南文档结构设计
静态文档面向「开发者 + AI 编程智能体」双重读者，采用清晰的分节结构：
1. **快速检查模型压缩方式（零依赖）**：提供一段可直接运行的 Node.js 单行/短脚本，按 glTF 2.0 二进制规范读取 `.glb` 前 20 字节头与首个 JSON Chunk，输出 `extensionsUsed` 和 `extensionsRequired`。
2. **扩展与 Three.js 加载方案对照表**：映射 `KHR_draco_mesh_compression`、`EXT_meshopt_compression`、`KHR_texture_basisu`、`KHR_mesh_quantization`、`EXT_texture_webp` 到所需 Three.js 模块及是否需要静态解码器资源。
3. **解码器资源准备**：明确说明从用户项目本地 `node_modules/three/examples/jsm/libs/draco/gltf/` 与 `node_modules/three/examples/jsm/libs/basis/` 拷贝到静态资源目录（如 `public/draco/`、`public/basis/`），`MeshoptDecoder` 直接 ES Module 导入。
4. **Three.js 完整加载代码示例**：给出按需挂载 `DRACOLoader`、`MeshoptDecoder`、`KTX2Loader`（含 `ktx2Loader.detectSupport(renderer)`）的清晰模板与常见注意事项（路径末尾 `/`、资源释放、Vite `BASE_URL`）。

## Risks / Trade-offs

- **[顶栏横向空间在中等宽度视口下可能拥挤]** → `.header-file` 已有 `overflow: hidden; text-overflow: ellipsis; white-space: nowrap` 截断机制，为 `.header-guide` 和 `.header-note` 设置 `flex-shrink: 0` 确保操作按钮永不被挤压换行。
- **[Three.js 版本演进导致 jsm 路径细微变化]** → 文档中明确标注标准 `three/examples/jsm/...` 路径，并提示智能体在执行拷贝前先确认项目本地 `node_modules/three/examples/jsm/libs/` 实际目录结构。
