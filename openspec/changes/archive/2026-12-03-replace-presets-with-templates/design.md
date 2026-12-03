# Design

## Context

左侧配置栏目前由 `ControlPanel` 承载，原本为兼容左侧上传框而采用了“3 档黑盒预设卡片 + 折叠高级设置”布局。自上传框迁入中央 3D 视口后，整个左侧 `280px` 面板已完全服务于压缩配置。当前预设将不同算法组合（Meshopt/Draco、WebP/KTX2）与隐藏参数（减面、量化位数）混在“高保真/均衡/极致体积”标签下（详见 `proposal.md`）。

## Goals / Non-Goals

**Goals:**
- 将 `config` 作为压缩配置的单一数据源，移除冗余的 `preset` 独立状态，模板激活态与「自定义」状态完全由 `matchPreset(config)` 实时推导。
- 提供 4 个直观标注技术组合的紧凑方案模板（2x2 网格），并让核心几何与纹理参数常驻可见。
- 消除无效控件与跨格式质量越界问题（`textureFormat === 'keep'` 时隐藏尺寸与质量；`WebP` 与 `KTX2` 切换时自动换算质量值）。
- 仅在 `draco` / `quantize` 模式下提供可折叠的量化精度子项，让原本隐藏在预设里的 `positionBits` / `normalBits` / `texcoordBits` 透明可调。

**Non-Goals:**
- 不修改后台 Worker 压缩引擎管线与编码算法实现（`src/worker/*` 保持不变）。
- 不新增新的压缩编码器或第三方 UI 依赖库。

## Decisions

1. **配置单一数据源 + 有效字段匹配 (`matchPreset`)**
   - **决策**：`App.tsx` 仅维护 `config` 状态与 `resultPreset: PresetId | null`（记录本次压缩开始时的匹配模板），不再单独维护容易与 `config` 脱节的 `preset` 状态。`matchPreset(config)` 按当前生效的字段比对模板：当 `simplify === false` 时忽略 `ratio/error`，当 `textureFormat === 'keep'` 时忽略 `maxTextureSize/quality`，当 `geometry` 为 `meshopt`/`none` 时忽略 `positionBits/normalBits/texcoordBits`。
   - **备选方案**：保留独立的 `preset` 状态并做全字段严格相等对比。缺点是用户在切回某算法或开关减面后可能残留无意义的旧字段导致误判为“自定义”。

2. **4 个场景方案模板（2x2 紧凑按钮网格）**
   - **决策**：使用 `web-standard`（Web 通用：`Draco · WebP`）、`fast-decode`（动画保真：`Meshopt · WebP`）、`gpu-ktx2`（显存优化：`Meshopt · KTX2`）、`ultra-compact`（极限瘦身：`Draco · KTX2 · 减面`），默认选中 `web-standard`。每个按钮以两行呈现（场景名 + 核心算法摘要），hover 提示适用场景，去除单选圆圈以弱化“互斥黑盒”心智。
   - **备选方案**：保留 3 档纵向大卡片仅修改文案。缺点是占用过多纵向空间，导致下方常驻关键参数默认超出可视区域需要滚动。

3. **纹理格式切换自动换算质量值**
   - **决策**：`WebP` 质量区间为 `1–100`，`KTX2 (ETC1S/UASTC)` 质量区间为 `1–255`。在二者之间切换时按比例映射并钳位到目标区间（`round(q / 100 * 255)` 或 `round(q / 255 * 100)`），避免切换回 WebP 时出现 `180 / 100` 的越界状态。

4. **量化精度作为条件折叠子项**
   - **决策**：仅在 `geometry === 'draco' || geometry === 'quantize'` 时在「几何压缩」分组底部显示紧凑的「量化精度」折叠条，折叠态右侧直接展示 `14/10/12 bit` 摘要，展开后提供 3 个 bit 滑块（位置 8–16、法线 6–12、UV 8–14）。既保持首屏简洁，又彻底消除隐藏参数。

## Risks / Trade-offs

- [现有测试与引用依赖旧预设 ID（`balanced` / `high-fidelity`）] → 同步更新 `tests/presets/compressionPresets.test.ts`、`tests/worker/geometry.test.ts`、`tests/worker/compression.worker.test.ts` 及 `src/docs/threejs-guide.md` 中的示例文件名。
- [左栏常驻参数增多后在较矮屏幕下可能触发滚动] → 保持紧凑 2x2 模板网格与条件展开（减面参数、量化精度默认折叠、原样纹理隐藏尺寸质量），并保留现有左栏内部独立滚动条与 `scrollbar-gutter: stable` 对齐机制。
