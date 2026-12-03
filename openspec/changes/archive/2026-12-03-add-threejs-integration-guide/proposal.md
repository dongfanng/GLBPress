# Proposal

## Why

使用 GLBPress 压缩后的 `.glb` 模型会根据压缩选项启用不同的 glTF 扩展（如 `KHR_draco_mesh_compression`、`EXT_meshopt_compression`、`KHR_texture_basisu` 等），直接使用 Three.js 默认 `GLTFLoader` 加载会报错。为了帮助开发者及使用 AI 编程智能体的用户在替换压缩模型后快速完成接入，需要在工作台顶栏右上角提供一份完整、静态的 Three.js 接入指南 Markdown 文档，支持一键复制与本地下载。

## What Changes

- 在工作台顶栏（`44px` `.topbar`）右侧新增 **Three.js 接入说明** 入口，仅提供「复制 Markdown」与「下载 `.md` 文件」两个直接操作（不引入下拉菜单，不在下载区重复添加入口或状态高亮）。
- 新增一份完整静态的 Three.js 接入指南 Markdown 文档内容，覆盖：
  - **模型压缩方式检查方法**：提供零依赖脚本（读取 `.glb` 二进制文件头 JSON 块），帮助用户或智能体快速检查任意 `.glb` 文件的 `extensionsUsed` / `extensionsRequired`，从而选择正确的加载方案（适配一次处理多个不同压缩格式模型的场景）。
  - **glTF 扩展与 Three.js 解码器对照表**：覆盖 GLBPress 支持的全部输出格式（Draco、Meshopt、KTX2/Basis ETC1S & UASTC、Quantize、WebP）。
  - **解码器资源来源与 Three.js 完整加载示例**：明确指导直接从用户项目已安装的 `node_modules/three/examples/jsm/libs/` 拷贝 Draco / Basis 解码器到静态资源目录（本界面不提供任何二进制下载，确保来源可信且版本一致），并给出常见注意事项。

## Capabilities

### New Capabilities

<!-- 本次变更聚焦于工作台顶栏功能扩展，无需新增独立 capability -->

### Modified Capabilities

- `compression-workbench`: 新增工作台顶栏右上角「Three.js 接入说明」静态 Markdown 文档的复制与下载需求，并约束其保持现有 `44px` 顶栏高度、暗夜松绿主题样式与无下拉菜单的简洁交互。

## Impact

- **Affected UI**: `src/App.tsx`（顶栏右侧布局与操作按钮）、`src/style.css`（顶栏按钮样式与反馈状态）、新增静态文档模块（如 `src/lib/threejsGuide.ts` 或 `src/docs/threejsGuide.ts`）。
- **Dependencies**: 无新增第三方依赖，复用现有 `lucide-react` 图标与 `src/components/ui/button.tsx` 组件。
- **Compatibility**: 仅增加顶栏只读辅助操作，不影响现有压缩引擎、3D 预览、单屏布局或导出文件名行为。
