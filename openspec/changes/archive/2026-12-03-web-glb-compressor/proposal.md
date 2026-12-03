# 变更提案（Proposal）

## Why

原有文博项目的 Node.js CLI 脚本强依赖本地原生二进制（KTX-Software 的 `toktx`、`sharp` 及运行时 `npx` 调用），且每次固定批量生成 LOD0/1/2 全套模型，难以直接复用于日常在线化工作流。将 GLBPress 完全重构为部署在 Cloudflare Pages 上的纯前端 WASM 静态 Web 应用，不仅零服务器与带宽成本、确保敏感三维资产不离开用户本地浏览器，还能将日常操作聚焦为“选择压缩级别并导出单个优化后 GLB”。

## What Changes

- **BREAKING**：彻底移除历史 Node.js CLI 脚本、本地二进制依赖（`KTX-Software-4.4.0-Windows-x64.exe`、`sharp`、`npx gltf-transform`）、强制多级 LOD 批量生成以及重型数据清洗验收报表，完全作为全新静态前端项目重建（Vite + React + TypeScript + Tailwind CSS + Three.js）。
- 新增纯浏览器 Web Worker GLB 压缩引擎：支持 Draco / Meshopt / Quantize 几何压缩、可选单目标网格简化（`MeshoptSimplifier`）、浏览器原生 `OffscreenCanvas` WebP 纹理转码与缩放，以及按需懒加载的 Basis Universal WASM KTX2（`ETC1S` / `UASTC`）纹理编码。
- 新增聚焦单模型的工作台交互流程：拖拽上传 GLB、选择 3 档压缩级别预设（`高保真` / `均衡` / `极致体积`）并支持折叠展开高级自定义参数、实时阶段进度与压缩前后指标对比、以及单文件 GLB 下载。
- 新增交互式 Three.js 3D 预览视口：支持原模型与压缩后模型的同视角切换对比与线框模式，完整集成 `DRACOLoader`、`MeshoptDecoder` 与按需初始化的 `KTX2Loader`。
- 新增 Cloudflare Pages 静态托管配置（`public/_headers` 配置 `COOP`/`COEP` 响应头，并将全部 WASM 文件同源托管于 `public/wasm/`），KTX2 编码始终在后台 Worker 内单线程执行，不依赖 `SharedArrayBuffer`。

## Capabilities

### New Capabilities
- `glb-compression-engine`：浏览器端 Web Worker GLB 压缩管线，覆盖几何压缩、可选单目标网格简化、WebP 与按需懒加载 KTX2（ETC1S/UASTC）纹理编码、面向几百 MB 大模型的内存受控处理与同源 WASM 加载。
- `compression-workbench`：面向单模型的在线压缩工作台界面，覆盖 GLB 上传校验、3 档压缩级别预设与可折叠高级参数微调、实时进度与体积/几何指标对比、以及单个压缩后 GLB 下载。
- `glb-3d-preview`：交互式 Three.js 3D 预览与对比视口，支持 Draco、Meshopt、WebP 与 KTX2 资产渲染、同视角原模型/压缩后切换与 GPU 资源释放。

### Modified Capabilities
<!-- 无：当前仓库尚无既有 OpenSpec 能力规范，本次作为全新前端项目开发。 -->

## Impact

- **仓库结构**：根目录重构为 Vite + React + TypeScript 单页应用；实施阶段将清理历史 Node.js 脚本与本地大文件（`src/`、`gltf_lod_generator.js`、`batch_lod_generator.js`、`gltf_transform_compress.js`、`KTX-Software-*.exe` 等）。
- **依赖变更**：移除 `sharp`、`gltf-pipeline` 及外部 `toktx` 依赖；引入 `react`、`react-dom`、`vite`、`typescript`、`tailwindcss`、`three`、`@gltf-transform/core`、`@gltf-transform/extensions`、`@gltf-transform/functions`、`draco3dgltf`、`meshoptimizer` 与浏览器端 Basis Universal KTX2 WASM 编码包。
- **部署方式**：静态构建产物（`dist/`）直接部署至 Cloudflare Pages，包含 `public/_headers`（`COOP`/`COEP`）与同源 `public/wasm/` 二进制文件。
