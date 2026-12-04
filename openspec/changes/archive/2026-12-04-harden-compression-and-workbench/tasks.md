# Tasks

## 1. 压缩引擎核心修复与单元测试（Worker 管线）

- [x] 1.1 修改 `src/worker/texture-ktx2.ts` 按 sRGB 白名单（`baseColorTexture`、`emissiveTexture`）设置 `isPerceptual` 与 `isSetKTX2SRGBTransferFunc`，使线性数据贴图（`metallicRoughnessTexture`、`occlusionTexture`、`normalTexture`）按线性空间编码；在 `tests/worker/texture-ktx2.test.ts` 中补充 sRGB 与线性贴图编码断言并运行 `npx vitest run tests/worker/texture-ktx2.test.ts` 验证通过
- [x] 1.2 修改 `src/worker/texture-ktx2.ts` 与 `src/worker/texture-webp.ts`，遇到已有 `image/ktx2` 纹理时安全跳过并上报进度，并在编码完成后清理不再使用的旧纹理扩展（`EXT_texture_webp` / `KHR_texture_basisu`）；补充对应单测并运行 `npx vitest run tests/worker/texture-ktx2.test.ts tests/worker/texture-webp.test.ts` 验证通过
- [x] 1.3 修改 `src/worker/texture-webp.ts` 移除已有 `image/webp` 且尺寸未超限时的短路跳过逻辑，使 `quality` 调整始终触发重编码；在 `tests/worker/texture-webp.test.ts` 补充重编码单测并验证通过
- [x] 1.4 修改 `src/worker/geometry.ts` 在 `compressGeometry` 开始前清理源文档残留的 `KHR_draco_mesh_compression` 与 `EXT_meshopt_compression` 扩展并格式化代码；在 `tests/worker/geometry.test.ts` 补充已压缩模型切回 `none` 与切换算法的回归测试并运行 `npx vitest run tests/worker/geometry.test.ts` 验证通过
- [x] 1.5 格式化 `src/worker/stats.ts` 并新增 `tests/worker/stats.test.ts` 覆盖无索引几何体与图元模式（`4`/`5`/`6`）统计，运行 `npx vitest run tests/worker/stats.test.ts` 验证通过

## 2. 工作台状态、边界防护与单元测试

- [x] 2.1 修改 `src/hooks/useCompressor.ts` 在压缩完成、失败或捕获异常时同步将 `progress` 重置为 `null`；新增 `tests/hooks/useCompressor.test.ts`（mock `Worker`）验证正常完成、取消竞态与失败态进度重置并运行 `npx vitest run tests/hooks/useCompressor.test.ts` 验证通过
- [x] 2.2 修改 `src/components/MetricsPanel.tsx`：将 `stages` 类型收窄为 `Record<CompressionStage, string>`，新增 `error` 状态分支（「压缩失败」徽章与 `.status-dot.error`），为体积变化率增加 `file.size === 0` 防护与体积减少/增加区分展示，并将高亮行改为 `.metric-row-savings` 语义类名；补充对应工具函数/状态逻辑单元测试并运行 `npx vitest run` 验证通过
- [x] 2.3 修改 `src/components/ControlPanel.tsx` 为简化误差阈值 `error` 输入增加 `[0, 1]` 边界钳制与 `NaN` 防护；补充边界钳制单元测试并运行 `npx vitest run` 验证通过

## 3. 3D 视口渲染与统计优化

- [x] 3.1 修改 `src/components/Viewport3D.tsx`，在无模型加载或 `document.hidden` 为 `true` 时暂停 `requestAnimationFrame` 渲染循环，并在模型加载、视口 resize、切换 `原模型/压缩后`、切换线框及页面恢复可见时恢复渲染；运行 `npx tsc --noEmit` 验证类型无误
- [x] 3.2 修改 `src/components/Viewport3D.tsx`，将原始模型纹理统计与 `disposeModel` 图像源释放统一改为按 `texture.source` 去重，确保与 `src/worker/stats.ts` 口径一致；运行 `npx vitest run tests/components/viewportUploadHitbox.test.ts` 验证现有视口测试通过

## 4. 构建配置、样式清理与格式化

- [x] 4.1 修改 `vite.config.ts` 为 `preview.headers` 补充 `Cross-Origin-Opener-Policy` 与 `Cross-Origin-Embedder-Policy` 响应头，并统一格式化 `vite.config.ts` 与 `index.html`；运行 `npx tsc --noEmit` 验证配置类型正确
- [x] 4.2 清理 `src/style.css`：将 `.metric-row:nth-of-type(4) strong` 替换为 `.metric-row-savings strong` 并补充 `.status-dot.error` 与体积增加样式，移除已废弃的旧版死代码样式并合并重复的 `:root`、`.left-panel`、`.viewport-toolbar`、`.viewport-placeholder`、`.progress-track` 规则；运行 `npx vitest run tests/components/viewportUploadHitbox.test.ts` 验证关键选择器完整保留

## 5. 集成验证

- [x] 5.1 运行完整测试套件 `npm test` 与生产构建 `npm run build`，确认全部测试通过、TypeScript 零错误且打包产物正常生成
