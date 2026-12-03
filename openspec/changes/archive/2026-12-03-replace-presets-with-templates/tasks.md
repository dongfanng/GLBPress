# Tasks

## 1. 方案模板数据模型与匹配逻辑

- [x] 1.1 更新 `src/types/compression.ts` 中的 `PresetId` 为 `'web-standard' | 'fast-decode' | 'gpu-ktx2' | 'ultra-compact'`，并在 `src/presets/compressionPresets.ts` 中定义 4 个快捷方案模板、`DEFAULT_PRESET_ID`、基于有效字段比对的 `matchPreset`、`isCustomConfig` 与支持自定义后缀的 `exportFilename`；同步更新 `tests/presets/compressionPresets.test.ts`、`tests/worker/geometry.test.ts` 与 `tests/worker/compression.worker.test.ts`，运行 `npm test` 验证全部单元测试通过。
- [x] 1.2 更新 `src/docs/threejs-guide.md` 中的示例导出文件名以与新模板命名保持一致，并验证 `tests/lib/threejsGuide.test.ts` 通过。

## 2. 左侧控制面板重构与样式适配

- [x] 2.1 重构 `src/components/ControlPanel.tsx` 为「2x2 快捷方案模板网格 + 常驻几何压缩分组 + 常驻纹理压缩分组」，补充 `Draco/Quantize` 模式下的「量化精度」条件折叠子项（显示 bit 摘要与 3 组量化滑块）、`textureFormat === 'keep'` 时隐藏纹理尺寸/质量控件以及 `WebP`/`KTX2` 切换时的质量值按比例换算，并验证点击模板与微调参数时状态切换准确。
- [x] 2.2 更新 `src/App.tsx` 移除冗余的 `preset` 独立状态，改为以 `config` 作为单一数据源并通过 `matchPreset(config)` 记录导出模板后缀，验证导出文件名在匹配模板时输出 `_<模板ID>.glb`、自定义时输出 `_custom.glb`。
- [x] 2.3 在 `src/style.css` 中补充快捷方案 2x2 网格、分组标题、参数数值行及内嵌量化折叠区的暗夜松绿深色样式，保持桌面端一屏 `100vh` 无页面级纵向滚动且左栏内部独立滚动对齐。

## 3. 构建与端到端验证

- [x] 3.1 运行 `npm run build` 与 `npm test`，确认 TypeScript 类型检查、Vite 生产构建及全部单元测试零错误通过。
