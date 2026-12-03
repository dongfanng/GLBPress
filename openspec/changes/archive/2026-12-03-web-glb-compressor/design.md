# 技术设计（Design）

## Context

项目动机与变更范围参见 `proposal.md`。本仓库将从零重构为部署在 Cloudflare Pages 上的纯前端静态单页应用。日常待处理的 GLB 模型体积多在 100 MB 以内，少数扫描资产可达几百 MB，因此浏览器单标签页内存上限（约 2–4 GB）与主线程流畅度是最核心的架构约束。

## Goals / Non-Goals

**Goals：**
- 将完整的 GLB 读取 → 清理/简化 → 纹理编码 → 几何压缩 → 二进制导出管线全部置于独立 Web Worker 中执行，零后端依赖。
- 通过 Transferable `ArrayBuffer` 零拷贝传递、原地文档变换与逐张串行纹理编码（及时释放缓冲），将几百 MB 大模型的峰值内存控制在安全范围内。
- 同时支持零额外体积的浏览器原生 WebP 编码，以及基于同源 Basis Universal WASM 的按需懒加载 KTX2（`ETC1S` / `UASTC`）编码。
- 提供基于 Three.js 的 3D 预览视口，完整支持 Draco、Meshopt、WebP 与 KTX2 解码，支持同视角前后对比与彻底的 GPU 资源回收。
- 输出纯静态构建目录（`dist/`）直接部署至 Cloudflare Pages，通过 `public/_headers` 配置 `COOP`/`COEP` 响应头；KTX2 编码始终在 Worker 内单线程执行。

**Non-Goals：**
- 不提供后端服务、用户体系、云端存储或 HTTP API。
- 不实现多级 LOD 批量生成或 ZIP 打包下载。
- 不兼容历史 Node.js CLI 脚本，也不保留重型网格缺陷审计报表。
- 第一版聚焦自包含的 `.glb` 文件，暂不处理 `.gltf` + 外部 `.bin`/分散贴图文件夹。

## Decisions

### 1. 前端架构与目录规划
- **选型**：Vite + React 19 + TypeScript + Tailwind CSS v4 + Three.js，根目录直接作为前端项目：
  - `src/types/`：压缩预设、详细配置项、Worker 消息协议与模型统计指标类型定义。
  - `src/presets/`：3 档内置压缩预设（`high-fidelity`、`balanced`、`ultra-compact`）、自定义覆写判定与导出文件名格式化。
  - `src/worker/`：独立模块 Web Worker（`compression.worker.ts`）及拆分后的处理管线模块（`io.ts`、`geometry.ts`、`texture-webp.ts`、`texture-ktx2.ts`、`stats.ts`）。
  - `src/components/`：`Dropzone`（上传区）、`ControlPanel`（压缩级别预设 + 可折叠高级参数）、`Viewport3D`（Three.js 视口与对比工具栏）、`MetricsPanel`（进度条、前后指标对比与下载）。
  - `public/wasm/`：通过 `postinstall` / `prebuild` 脚本从 `node_modules` 复制的同源 WASM 二进制文件（Draco 编解码器、Three.js Basis 转码器、Basis KTX2 编码器）。
  - `public/_headers`：Cloudflare Pages 的 `COOP`/`COEP` 静态响应头配置。
- **备选方案**：将旧代码移入 `legacy/` 或拆成 Monorepo。因历史项目已单独归档备份，干净的根目录 SPA 更利于直接对接 Cloudflare Pages 零配置部署。

### 2. 内存受控的 Web Worker 压缩管线
- **选型**：主线程通过 `useCompressor` Hook 管理单个模块 Worker，采用递增任务 ID 管理状态，取消任务时通过 `worker.terminate()` 立即中止并按需重建。
  - 主线程仅保留原始 `File` 句柄（不常驻额外二进制拷贝）；每次点击压缩时调用 `await file.arrayBuffer()` 读取并通过 `postMessage(msg, [buffer])` 零拷贝移交 Worker，从而支持对同一文件反复切换不同级别重压。
  - Worker 内部对单个 `Document` **原地执行**所有变换（`prune`、`dedup`、可选 `weld` + `simplify`、纹理编码、几何压缩），彻底避免 `cloneDocument()` 带来的双倍内存开销。
  - `io.writeBinary(document)` 完成后将结果 `Uint8Array.buffer` Transfer 回主线程，并立即置空 `Document` 引用以便 GC 回收。
- **备选方案**：主线程同步执行 `gltf-transform` 或保留多份 `Document` 副本。对几百 MB 模型会导致页面假死和堆内存翻倍引发 OOM，故舍弃。

### 3. 纹理编码管线（原生 WebP + 懒加载 KTX2 WASM）
- **选型**：
  - **WebP（`texture-webp.ts`）**：顺序遍历 `document.getRoot().listTextures()`。若纹理已是 WebP 且未超出 `maxTextureSize` 则直接跳过；否则用 `createImageBitmap(new Blob([bytes], { type: mimeType }))` 解码，按需计算保持宽高比的缩放尺寸，绘制到 `OffscreenCanvas` 后调用 `convertToBlob({ type: 'image/webp', quality })`，随即调用 `bitmap.close()` 立即释放解码位图，再写回 `texture.setImage(webpBytes).setMimeType('image/webp')` 并注册 `EXTTextureWebP`。
  - **KTX2（`texture-ktx2.ts`）**：仅当 `textureFormat` 为 `etc1s` 或 `uastc` 时动态 `import()` Basis Universal KTX2 WASM 编码器。逐张经 `createImageBitmap` + `OffscreenCanvas` 解码与缩放为 RGBA 像素后立即 `bitmap.close()`，调用 Basis WASM 编码为 `ETC1S` 或 `UASTC`（带 RDO/Zstd 超压缩；始终在 Worker 内单线程执行，不依赖 `SharedArrayBuffer` 或 `self.crossOriginIsolated`），写回 `image/ktx2` 并注册 `KHRTextureBasisu`。
  - **法线贴图保护**：对 `normalTexture` 槽位执行 KTX2 编码时，自动切换为线性空间 / UASTC（或法线模式），避免 sRGB ETC1S 量化破坏法线方向。
- **备选方案**：用 `@jsquash/webp` WASM 编码 WebP，或在首屏预加载 KTX2 WASM。浏览器原生 `OffscreenCanvas` 编码 WebP 更快且零包体积；KTX2 按需懒加载可避免 WebP 用户白白下载 1.5–2 MB WASM。

### 4. 三档压缩级别预设与高级参数
- **选型**：
  - **`high-fidelity`（高保真）**：几何 `meshopt`（medium），不减面，纹理 `webp` 质量 `90`，分辨率保持原尺寸。
  - **`balanced`（均衡 · 默认）**：几何 `draco`（位置 14 bit / 法线 10 bit / UV 12 bit），不减面，纹理 `webp` 质量 `80`，最大分辨率 `2048`。
  - **`ultra-compact`（极致体积）**：几何 `draco`（位置 12 bit / 法线 8 bit / UV 10 bit），开启减面（比例 `0.6`，误差 `0.01`），纹理 `etc1s` 质量 `180`，最大分辨率 `1024`。
- 折叠的「高级设置」允许逐项覆写：几何算法（`draco` | `meshopt` | `quantize` | `none`）、减面开关与比例滑块（`0.1`–`1.0`）、纹理格式（`keep` | `webp` | `etc1s` | `uastc`）、最大分辨率（原尺寸 | `4096` | `2048` | `1024`）及纹理质量。

### 5. Three.js 3D 预览与同源 WASM 托管
- **选型**：
  - 所有 WASM 解码与编码二进制统一同源托管在 `public/wasm/` 下：
    - `public/wasm/draco/`（Draco 编解码器）
    - `public/wasm/basis/`（Three.js `KTX2Loader` 转码器与 Basis KTX2 编码器）
  - 因为 Cloudflare Pages 的 `public/_headers` 开启了 `COOP: same-origin` 与 `COEP: require-corp`，**所有静态资源（含 WASM）必须同源加载**，禁止引用外部 CDN，防止被浏览器 CORP 策略拦截。
  - `Viewport3D` 复用单个 `WebGLRenderer`、`PerspectiveCamera` 与 `OrbitControls`。在 `原模型` 与 `压缩后` 之间切换时，仅切换显示对应场景组，**保持相机位置与目标点不变**；每次上传新模型或重新压缩时，递归 `dispose()` 旧模型的 Geometry / Material / Texture 并 `URL.revokeObjectURL()`。
  - `KTX2Loader` 按需懒初始化，仅在加载包含 `KHR_texture_basisu` 的 GLB 时启动。

## Risks / Trade-offs

- **[300MB+ 且含多张 8K 贴图的 GLB 可能触发浏览器 OOM]** → 缓解措施：主线程仅持 `File` 句柄；Worker 内不执行 `cloneDocument()`；纹理逐张串行编码并立即 `bitmap.close()`；上传文件大于 200 MB 时在界面提示建议开启 `maxTextureSize <= 2048`。
- **[单线程处理大贴图时，UASTC/ETC1S 编码可能偏慢]** → 缓解措施：在 Worker 中执行编码，并配合逐张纹理进度条与随时取消按钮提升体验。
- **[部分旧版浏览器 `OffscreenCanvas.convertToBlob({ type: 'image/webp' })` 可能静默回退为 PNG]** → 缓解措施：校验返回 Blob 的 `type === 'image/webp'`，若不支持则给出提示或保留原纹理，避免将 PNG 字节错误标记为 WebP。
- **[开发环境与 Cloudflare Pages 生产环境的 WASM 路径不一致]** → 缓解措施：统一使用基于 `import.meta.env.BASE_URL` 的路径拼装，并通过 `scripts/copy-wasm.mjs` 在 `postinstall` / `prebuild` 自动同步 `public/wasm/`。

## Migration Plan

1. 清理历史 Node.js CLI 脚本与大文件（`src/`、`gltf_lod_generator.js`、`batch_lod_generator.js`、`gltf_transform_compress.js`、`KTX-Software-4.4.0-Windows-x64.exe`、`temp/`），保留 `openspec/`、`.agents/` 与 `.git/`。
2. 在仓库根目录初始化 Vite + React + TypeScript + Tailwind 项目，验证 `npm run build` 生成自包含的 `dist/`（含 `_headers` 与 `wasm/`）。
3. 在 Cloudflare Pages 配置构建命令 `npm run build`、输出目录 `dist` 完成上线部署。
