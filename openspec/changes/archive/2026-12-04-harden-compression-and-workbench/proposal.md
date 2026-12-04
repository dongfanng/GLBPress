# Proposal

## Why

全量代码审查发现 GLBPress 在压缩引擎正确性（KTX2 线性贴图色彩空间误标、输入已有 KTX2 纹理崩溃、二次压缩残留旧几何扩展、已有 WebP 忽略质量参数）、工作台状态与边界处理（压缩失败仍显示“准备就绪”、零字节与体积增大显示异常、误差输入缺少边界钳制）、3D 视口空闲功耗与统计口径，以及样式与工程维护性（`style.css` 大量死代码与脆弱选择器、`preview` 缺少 COOP/COEP 响应头、关键模块缺少单测）方面存在 10 项待改进问题。在继续迭代新功能前集中加固这些问题，可以显著提升压缩结果质量、异常场景稳定性与长期可维护性。

## What Changes

- **压缩引擎加固（高/中优先级）**：
  - 修复 KTX2 编码器色彩空间判定：按白名单仅对 sRGB 颜色贴图（`baseColorTexture`、`emissiveTexture`）开启 `isPerceptual` 与 `isSetKTX2SRGBTransferFunc`，法线、金属粗糙度、AO 等线性数据贴图统一按线性编码。
  - 修复含已有 `image/ktx2` 纹理的 GLB 再次进入 WebP / KTX2 编码管线时 `createImageBitmap` 抛错崩溃的问题，改为安全跳过并保留原纹理与扩展。
  - 在几何压缩前清理源文档残留的旧几何压缩扩展（`KHR_draco_mesh_compression`、`EXT_meshopt_compression`），并在纹理格式转换后清理不再使用的旧纹理扩展，确保二次压缩或切换为 `none` 时输出准确。
  - 移除 WebP 编码中“已是 `image/webp` 且尺寸未超限即直接跳过”的短路逻辑，确保调整 `quality` 参数始终生效。
- **工作台状态反馈与边界防护（高/中优先级）**：
  - 修复压缩失败时状态卡片仍显示绿点与“准备就绪”的不一致状态，增加“压缩失败”状态徽章、错误状态点，并在任务结束/失败时清空 `progress`。
  - 为简化误差阈值 `error` 输入增加 `[0, 1]` 范围钳制与 `NaN` 防护；为体积变化率增加 `file.size === 0` 保护，并在压缩后体积增大时明确区分“体积增加/减少”展示。
  - 将 `MetricsPanel.tsx` 的 `stages` 映射类型收窄为 `Record<CompressionStage, string>`。
- **3D 视口渲染与统计优化（中优先级）**：
  - 优化 `Viewport3D` 渲染循环：在未加载模型或页面处于后台不可见（`document.hidden`）时暂停 `requestAnimationFrame` 空转，模型加载或交互时恢复渲染。
  - 统一 `Viewport3D` 原始模型纹理统计口径为按 `texture.source` 去重，与后台 `worker/stats.ts` 保持一致，并在销毁时按源安全释放。
- **配置、样式清理与测试加固（中/低优先级）**：
  - 为 `vite.config.ts` 补充 `preview.headers`（COOP/COEP），使 `vite preview` 与 `vite dev` / 生产部署头保持一致。
  - 将 `.metric-row:nth-of-type(4)` 替换为显式语义类名，清理 `src/style.css` 中不再使用的旧版样式死代码与重复定义，统一格式化单行文件（`vite.config.ts`、`index.html`、`geometry.ts`、`stats.ts`）。
  - 评估并清理未实际使用的 Tailwind/样式辅助冗余（或保持组件库兼容前提下精简），补充 `useCompressor`、`worker/stats.ts`、KTX2 线性贴图、二次压缩清理、WebP 重编码等单元测试，降低对源码文本正则断言的脆弱依赖。

## Capabilities

### New Capabilities

（无新增独立能力，全部变更归属现有 3 个核心能力域）

### Modified Capabilities

- `glb-compression-engine`: 补充 KTX2 线性数据贴图色彩空间编码规则、已有 `image/ktx2` 纹理安全跳过机制、二次压缩与 `none` 模式的旧扩展清理要求，以及 WebP 质量重编码行为。
- `compression-workbench`: 补充压缩失败时的状态卡片反馈与进度重置要求、误差阈值边界钳制以及体积变化率零除/体积增大展示规则。
- `glb-3d-preview`: 补充空闲与后台不可见时的渲染循环暂停策略，以及按纹理图像源去重的原始模型纹理统计口径。

## Impact

- **Worker 压缩管线**：`src/worker/texture-ktx2.ts`、`src/worker/texture-webp.ts`、`src/worker/geometry.ts`、`src/worker/stats.ts`、`src/worker/compression.worker.ts`
- **前端组件与 Hook**：`src/hooks/useCompressor.ts`、`src/components/MetricsPanel.tsx`、`src/components/ControlPanel.tsx`、`src/components/Viewport3D.tsx`
- **样式与构建配置**：`src/style.css`、`vite.config.ts`、`index.html`
- **测试套件**：`tests/worker/`、`tests/hooks/`、`tests/components/` 下新增及更新单元测试
