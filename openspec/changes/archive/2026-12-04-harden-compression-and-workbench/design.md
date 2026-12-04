# Design

## Context

参见 [proposal.md](./proposal.md) 中的问题背景。本次变更横跨后台 Worker 压缩管线（`src/worker/`）、前端交互与状态层（`src/hooks/`、`src/components/`）、3D 视口（`src/components/Viewport3D.tsx`）、样式表（`src/style.css`）、Vite 配置（`vite.config.ts`）与测试套件（`tests/`），不引入新的外部运行时依赖，也不改变用户可见的布局结构与快捷方案定义。

## Goals / Non-Goals

**Goals:**
- 修复压缩引擎在 PBR 线性纹理色彩空间、已有 KTX2 输入、二次压缩旧扩展残留与已有 WebP 重编码上的正确性问题。
- 修复工作台在失败状态、零字节/体积增大统计以及误差阈值输入上的状态一致性与边界缺陷。
- 降低 3D 视口在无模型或页面后台状态下的渲染功耗，并统一前后端纹理统计口径。
- 统一 `dev` 与 `preview` 的跨源隔离响应头，清理 `src/style.css` 死代码与脆弱选择器，补齐关键模块单元测试。

**Non-Goals:**
- 不引入客户端 KTX2 转码回 PNG/WebP 的重型解码管线（源 GLB 已含 `image/ktx2` 时仅安全跳过并保留）。
- 不重构现有样式体系或移除已配置的 Tailwind CSS v4 基础设施（保留 `@import "tailwindcss"` 与 `@theme inline`，聚焦清理无用旧类与重复规则）。
- 不更改 `openspec/specs/` 既有的四套快捷方案配置参数与移动端响应式断点。

## Decisions

### 1. KTX2 色彩空间采用 sRGB 白名单判定
- **方案**：在 `encodeKTX2` 中分别收集：
  - `normalTextures`：`material.getNormalTexture()`
  - `srgbTextures`：`material.getBaseColorTexture()` 与 `material.getEmissiveTexture()`
  - 编码参数：`isNormalMap = normal`，`isUASTC = normal || format === 'uastc'`，`isPerceptual = isSrgb && !normal`，`isSetKTX2SRGBTransferFunc = isSrgb && !normal`。
- **理由**：glTF 2.0 PBR 规范中除 baseColor 与 emissive 外，metallicRoughness、occlusion、normal 及各类 PBR 扩展贴图均存储线性数据。相比黑名单列举所有线性贴图，白名单（sRGB 贴图固定且数量少）更安全且天然兼容未来扩展。
- **备选**：逐一列举 `getMetallicRoughnessTexture()`、`getOcclusionTexture()` 等线性槽位——易遗漏扩展贴图（如 clearcoat/sheen/transmission）。

### 2. 已有 `image/ktx2` 纹理安全跳过 + 旧扩展按需清理
- **方案**：
  - 在 `encodeWebP` 和 `encodeKTX2` 遍历纹理前，若 `texture.getMimeType() === 'image/ktx2'`，直接跳过该纹理并上报进度，避免调用浏览器不支持 KTX2 的 `createImageBitmap`。
  - 在 `encodeWebP` 完成后，若文档中已不存在 `image/ktx2` 纹理则清理 `KHR_texture_basisu`；在 `encodeKTX2` 完成后，若文档中已不存在 `image/webp` 纹理则清理 `EXT_texture_webp`。
  - 在 `compressGeometry` 开始前，遍历 `document.getRoot().listExtensionsUsed()`，对已存在的 `KHR_draco_mesh_compression` 与 `EXT_meshopt_compression` 调用 `dispose()`，再按本次 `config.geometry` 施加目标压缩。
- **理由**：`gltf-transform` 的 `WebIO.readBinary` 会将源 GLB 的扩展实例挂在 `Document` 上；若不显式 `dispose()`，切回 `none` 或更换压缩算法时 `writeBinary` 会再次按旧扩展写出或产生冲突。

### 3. WebP 编码移除同尺寸短路跳过
- **方案**：移除 `texture-webp.ts` 中 `texture.getMimeType() === 'image/webp' && size && (!limit || Math.max(...size) <= limit)` 的 `continue` 逻辑，统一按当前 `maxTextureSize` 与 `quality` 重编码非 KTX2 纹理。
- **理由**：用户在工作台中显式选择了 WebP 并调整质量滑块时，预期质量参数对所有可编码纹理生效；已有 WebP 直接跳过会让质量调节失效。

### 4. 工作台错误态与表单/指标边界处理
- **方案**：
  - `useCompressor.ts`：在 `onmessage`（收到 `result` / `error`）、`onerror` 与 `catch` 路径中同步调用 `setProgress(null)`。
  - `MetricsPanel.tsx`：将 `stages` 类型收窄为 `Record<CompressionStage, string>`；状态判定扩展为四态（`running` → 阶段名，`error` → `压缩失败` + 红色状态点 `.status-dot.error`，`result` → `压缩完成`，否则 `准备就绪`）；体积变化率在 `!file.size` 时显示 `—`，当 `after.bytes > file.size` 时明确显示 `增加 X.X%` 并区分样式，减少时显示 `减少 X.X%` 或 `X.X%`（保持原绿色高亮语义类 `.metric-row-savings` 替代 `.metric-row:nth-of-type(4)`）。
  - `ControlPanel.tsx`：误差阈值 `onChange` 使用辅助函数将输入解析后钳制到 `[0, 1]`，对 `NaN` 回退到 `0`（或保留合法值）。

### 5. `Viewport3D` 空闲/后台暂停渲染与按 `texture.source` 去重
- **方案**：
  - 维护 `shouldRender` 判定条件：`!document.hidden && (state.groups[0] !== null || state.groups[1] !== null)`。监听 `document` 的 `visibilitychange` 事件，并在模型加载完成/卸载时按需启动或停止 `requestAnimationFrame` 循环。
  - 原始模型统计纹理数量时改用 `Set<THREE.Source>`（收集 `texture.source`），与 `worker/stats.ts` 的 `root.listTextures().length` 对齐；`disposeModel` 同步按 `Set<THREE.Source>` 去重关闭 `ImageBitmap`。

### 6. 配置、样式清理与测试加固
- **方案**：
  - `vite.config.ts` 提取共享的 `isolationHeaders` 常量，同时赋给 `server.headers` 与 `preview.headers`，并将文件与 `index.html`、`src/worker/geometry.ts`、`src/worker/stats.ts` 统一格式化。
  - 梳理 `src/style.css` 中所有当前组件引用的类名，删除已废弃的旧版 `.dropzone`、`.preset*`、`.advanced*`、`.divider`、`.primary`/`.secondary`、`.notice`、`.badge` 等死代码，合并重复的 `:root`、`.left-panel`、`.viewport-toolbar`、`.viewport-placeholder`、`.progress-track` 规则，确保与 `viewportUploadHitbox.test.ts` 及移动端响应式规则完全兼容。
  - 新增单元测试覆盖 `useCompressor`（使用 mock `Worker` 测试正常完成、取消竞态与错误态）、`worker/stats.ts`、KTX2 线性/sRGB 编码与跳过已有 KTX2、旧几何/纹理扩展清理与 WebP 重编码。

## Risks / Trade-offs

- **[Risk] 删除 `src/style.css` 历史样式可能误删仍在生效的级联规则** → 清理前先全局检索每个待删类名在 `src/` 与 `tests/` 中的引用，清理后运行全量测试并对照桌面端/移动端关键选择器逐项核对。
- **[Risk] `Viewport3D` 暂停空转渲染后，窗口缩放或切换模型时可能出现未及时重绘** → 在 `resize`、模型加载完成、切换 `active`（原模型/压缩后）与切换线框 `wire` 时显式触发一帧渲染或确保循环已恢复。
- **[Risk] 对已有 WebP 纹理每次都重新编码会引入一次有损重压缩** → 仅在用户显式选择 `textureFormat: 'webp'` 执行压缩时触发；选择 `keep` 仍完全保留原纹理不变，行为符合用户预期。
