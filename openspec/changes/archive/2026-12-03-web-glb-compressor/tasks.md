# 实施任务清单（Tasks）

## 1. 项目初始化与 Cloudflare Pages 静态托管配置

- [x] 1.1 清理历史 Node.js CLI 脚本与本地二进制大文件（`src/`、`gltf_lod_generator.js`、`batch_lod_generator.js`、`gltf_transform_compress.js`、`KTX-Software-4.4.0-Windows-x64.exe`、`temp/`），保留 `openspec/`、`.agents/` 与 `.git/`，并验证仓库根目录干净无冗余旧脚本
- [x] 1.2 初始化 Vite + React + TypeScript + Tailwind CSS + Three.js + Vitest 基础工程（`package.json`、`tsconfig.json`、`vite.config.ts` 含开发服务器 `COOP`/`COEP` 响应头、`index.html`），并验证 `npm install` 与 `npm run build` 成功
- [x] 1.3 新增 Cloudflare Pages 静态响应头配置 `public/_headers`（`COOP: same-origin`、`COEP: require-corp`）及 `scripts/copy-wasm.mjs`（挂载到 `postinstall` 与 `prebuild`）自动复制同源 Draco 与 Basis/KTX2 WASM 至 `public/wasm/`，并验证 `npm run build` 后 `dist/_headers` 与 `dist/wasm/` 完整存在

## 2. 共享类型、压缩级别预设与 Worker 通信协议

- [x] 2.1 创建 `src/types/compression.ts`，定义 3 档压缩预设（`high-fidelity`、`balanced`、`ultra-compact`）、高级配置项（几何算法、减面开关/比例/误差、纹理格式、最大纹理尺寸、质量）、Worker 请求/进度/结果消息协议与模型统计指标类型，并验证 `npx tsc --noEmit` 通过
- [x] 2.2 实现 `src/presets/compressionPresets.ts`（预设参数表、自定义覆写检测、导出文件名格式化 `<原文件名>_<级别>.glb`），并在 `src/presets/compressionPresets.test.ts` 中编写 Vitest 单元测试验证通过

## 3. Web Worker GLB 压缩引擎

- [x] 3.1 实现 `src/worker/io.ts` 与 `src/worker/stats.ts`，基于 `@gltf-transform/core` `WebIO` 注册 `ALL_EXTENSIONS`、同源 Draco 编解码器与 `MeshoptEncoder`/`MeshoptDecoder`，并通过 Vitest 测试验证 GLB 二进制读写与统计信息提取
- [x] 3.2 实现 `src/worker/geometry.ts`，原地执行 `prune`、`dedup`、可选 `weld` + `MeshoptSimplifier` 单目标网格简化以及几何压缩（`draco`、`meshopt`、`quantize`、`none`）且不调用 `cloneDocument`，并通过 Vitest 测试覆盖各模式
- [x] 3.3 实现 `src/worker/texture-webp.ts`，逐张串行使用 `createImageBitmap` + `OffscreenCanvas` 完成等比缩放与 WebP 编码，编码后立即 `bitmap.close()`、校验 MIME 类型并注册 `EXTTextureWebP`，通过单元测试验证缩放计算与格式处理逻辑
- [x] 3.4 实现 `src/worker/texture-ktx2.ts`，通过动态 `import()` 按需懒加载 Basis Universal WASM KTX2 编码器，实现逐张 `ETC1S`/`UASTC` 编码、法线贴图安全处理、后台 Worker 内始终单线程编码与 `KHRTextureBasisu` 注册，并验证启用和未启用跨源隔离时均可单线程编码、懒加载行为与 KTX2 输出头字节
- [x] 3.5 实现 `src/worker/compression.worker.ts` 与主线程控制 Hook `src/hooks/useCompressor.ts`，采用 Transferable `ArrayBuffer` 零拷贝传输、有序阶段与逐张纹理进度上报、结构化错误处理以及 `worker.terminate()` 取消重拉机制，并通过 `npx tsc --noEmit` 与通信协议单元测试

## 4. 3D 预览与前后对比视口

- [x] 4.1 实现 `src/components/Viewport3D.tsx`，集成 Three.js `WebGLRenderer`、`PerspectiveCamera`、`OrbitControls`、`GLTFLoader`、同源 `DRACOLoader`、`MeshoptDecoder` 与按需懒初始化的同源 `KTX2Loader`，支持模型包围盒自动居中构图，并在开发服务器中加载样例 GLB 验证渲染正常
- [x] 4.2 实现 `原模型` / `压缩后` 同视角切换对比（保留相机位置与目标点）、线框模式开关以及替换模型/卸载时的递归 GPU 资源与 Blob URL 释放，并在浏览器中验证切换流畅且无 WebGL 警告

## 5. 工作台界面与导出流程

- [x] 5.1 实现 `src/components/Dropzone.tsx` 与 `src/components/ControlPanel.tsx`，支持 `.glb` 拖拽/选择校验、超大文件（>200 MB）提示标签、3 档压缩级别卡片与可折叠高级参数面板，并在浏览器中验证交互正常
- [x] 5.2 实现 `src/components/MetricsPanel.tsx` 与 `src/App.tsx`，组装三栏工作台布局（左侧配置、中间 3D 视口、右侧实时进度、压缩前后体积/压缩率/顶点与三角面数对比、取消按钮与单文件 GLB 下载），并在浏览器中验证端到端交互
- [x] 5.3 更新 `README.md`，补充本地开发命令、压缩级别与格式说明以及 Cloudflare Pages 部署步骤（`npm run build`、`dist`、`_headers`），并验证文档中的命令可正常执行

## 6. 端到端集成验证

- [x] 6.1 执行 `npm run test` 与 `npm run build`，确认无 TypeScript、单元测试或构建错误，且 `dist/` 包含 `_headers` 与全部必需的 `wasm/` 文件
- [x] 6.2 使用真实 `.glb` 模型在浏览器中完成全流程验收：上传 → 分别测试 `高保真`（Meshopt + WebP）、`均衡`（Draco + WebP）、`极致体积`（Draco + 减面 + ETC1S）→ 确认 WebP 模式下未加载 KTX2 WASM → 切换 `原模型`/`压缩后` 与线框对比 → 测试中途取消任务 → 下载压缩后的 GLB 并确认可正常打开
