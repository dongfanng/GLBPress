# Proposal

## Why

当前左侧配置栏提供的「高保真 / 均衡 / 极致体积」三档预设将不同的压缩算法（Meshopt / Draco、WebP / KTX2）和破坏性操作（网格减面、降量化位数）包装成了类似“压缩强度三档”的黑盒单选项，且核心参数默认折叠在「高级设置」中。用户无法直观看出各预设背后的技术栈差异与 Three.js 解码器依赖，容易产生心智误解。

## What Changes

- **弱化黑盒预设为「快捷方案模板」**：将原有的 3 档单选预设卡片替换为 4 个面向典型场景与技术组合的紧凑模板按钮（`Web 通用`、`动画保真`、`显存优化`、`极限瘦身`），并在卡片上直接标注所采用的核心算法组合（如 `Draco · WebP`、`Meshopt · KTX2`）。模板仅用于一键填充下方参数，通过实时比对当前生效配置决定高亮态，不再维护独立的“强绑定预设”黑盒状态。
- **关键压缩参数常驻可见**：移除原先折叠整组参数的「高级设置」入口，将核心参数按「几何压缩」（几何算法、网格减面开关及条件项）与「纹理压缩」（纹理格式，以及非原样模式下的最大纹理尺寸与纹理质量）分组直接常驻展示。
- **透明化量化精度与联动修正**：
  - 当几何算法为 `Draco` 或 `Quantize` 时，在几何分组内提供可折叠的「量化精度」子项（展示 `位置/法线/UV` 当前 bit 摘要），让原本隐藏在预设中的量化位数变化透明可调。
  - 当纹理格式为「保持原样」时隐藏无效的最大纹理尺寸与纹理质量控件；在 `WebP (1-100)` 与 `KTX2 (1-255)` 之间切换纹理格式时自动按比例换算质量值，避免滑块越界。
- **导出文件名语义对齐**：若压缩时参数匹配某一方案模板，导出文件名使用 `<原文件名>_<模板ID>.glb`；若为自定义参数组合，则使用 `<原文件名>_custom.glb`。

## Capabilities

### New Capabilities
- 无

### Modified Capabilities
- `compression-workbench`: 将左侧“3 档压缩级别预设 + 折叠高级设置”变更为“4 个快捷方案模板 + 关键参数常驻可见 + 条件展开量化精度”；更新压缩后 GLB 导出文件名规则以区分方案模板与自定义配置；同步更新左栏控件交互场景描述。

## Impact

- `src/types/compression.ts`: 更新 `PresetId` 联合类型定义。
- `src/presets/compressionPresets.ts`: 定义 4 个方案模板元信息与默认配置，新增基于有效参数的 `matchPreset` 匹配逻辑，更新 `isCustomConfig` 与 `exportFilename`。
- `src/components/ControlPanel.tsx`: 重构为快捷方案网格 + 常驻几何/纹理分组 + 条件折叠量化精度子面板，增加纹理格式切换时的质量值换算。
- `src/App.tsx`: 移除冗余的独立 `preset` 状态，以 `config` 作为单一数据源并通过 `matchPreset(config)` 推导导出后缀。
- `src/style.css`: 为紧凑模板网格、分组标题、字段数值行和内嵌量化折叠区补充暗夜松绿主题样式。
- `tests/presets/compressionPresets.test.ts`、`tests/worker/geometry.test.ts`、`tests/worker/compression.worker.test.ts`: 更新预设 ID 引用与新增模板匹配、自定义导出命名单元测试。
