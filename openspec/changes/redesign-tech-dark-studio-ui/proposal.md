# Proposal

## Why

当前 GLBPress 工作台采用大面积偏灰绿的暗夜松绿配色，视觉层次较平、对比度偏低，中央 3D 视口在空态下缺少空间纵深感，侧边栏排版与表单控件质感也略显局促。按照全新设计参考（`docs/design/workbench-ui-reference.jpeg`）升级为深灰黑科技感暗色主题（Deep Tech Dark Mode + Emerald Tech Accent）并引入透视 3D 地面网格，可以显著提升专业生产力工具的现代质感、视觉引导与交互体验。

## What Changes

- **视觉体系升级（Deep Tech Dark Mode + Glassmorphism）**：将全局主题色板从偏灰绿的暗夜松绿升级为深灰黑科技底色、半透明磨砂卡片（Glassmorphism）、极细微光描边（Border Glow）与高饱和翡翠绿/荧光绿强调色及柔和光晕；优化顶栏、左右侧边栏留白与排版呼吸感。
- **中央 3D 视口透视地面网格与双段工具栏**：
  - 在 Three.js 3D 视口中新增边缘径向渐隐的透视 3D 地面网格与中心柔和翡翠环境光晕，空态下即可直观传达 3D 空间感（空闲态仅单帧渲染，保持零连续 RAF 消耗），加载模型后自动贴合包围盒底部并按模型尺寸自适应缩放。
  - 视口右上角工具栏升级为「上传模型 / 更换模型」按钮与「网格 | 线框」双段图标切换控件，支持独立开关地面网格与模型线框模式。
  - 视口左上角「原模型 / 压缩后」切换器升级为半透磨砂胶囊与翡翠微光选中态。
- **空态上传引导区强化**：将中央空态上传卡片升级为外层磨砂实线框 + 内嵌发光虚线框 + 渐变微光上传图标 + 背景漫反射光，同时严格保持点击热区限定在卡片自身。
- **左侧配置区与右侧结果区组件精细化**：
  - 左侧 2×2 快捷方案卡片增加圆角卡片与选中态高亮翡翠发光边框，标题栏与分区留白更舒展。
  - 重构 Select 下拉框、Switch 微动开关、荧光绿渐变 Slider 与标签外置的量化精度折叠选择外观。
  - 右侧模型数据表采用极细横线区隔与等宽数字对齐，状态卡片增加微光状态点，「开始压缩」升级为高亮翡翠渐变外发光 CTA 按钮，「下载 GLB」保持暗色描边次按钮样式。
- **业务与文案边界保持不变**：完整保留现有压缩引擎、参数逻辑、4 个快捷方案业务命名（`Web 通用`、`动画保真`、`显存优化`、`极限瘦身`）与顶栏「Three.js 加载指南」分体复制/下载功能，同步保证桌面 `100vh` 无纵向滚动与移动端响应式布局稳定。

## Capabilities

### New Capabilities

（无新增独立 capability，均归属于现有工作台与 3D 预览 capability 的演进。）

### Modified Capabilities

- `compression-workbench`: 将工作台主题与控件规范从「暗夜松绿 Studio」升级为「深灰黑科技感 + 翡翠微光 + 磨砂玻璃」视觉体系，优化侧边栏留白、快捷方案卡片、表单控件、模型数据表与主次 CTA 按钮质感，同步适配桌面端与窄屏移动端排布。
- `glb-3d-preview`: 升级 3D 视口一体化暗黑科技视觉风格与双层发光空态引导卡片，新增边缘渐隐的透视 3D 地面网格（空态单帧渲染、加载模型后自适应贴底与缩放）及视口右上角「网格 | 线框」双段切换交互。

## Impact

- **受影响组件**：`src/App.tsx`、`src/components/ControlPanel.tsx`、`src/components/MetricsPanel.tsx`、`src/components/Viewport3D.tsx`、`src/components/ui/*`。
- **受影响样式**：`src/styles/theme.css`、`src/styles/layout.css`、`src/styles/workbench.css`、`src/styles/controls.css`、`src/styles/viewport.css`、`src/styles/responsive.css`。
- **受影响测试**：`tests/components/viewportUploadHitbox.test.ts`（并检查样式引用路径）、新增/补充视口网格开关与组件交互验证测试。
- **无破坏性变更**：不修改 `src/worker/*` 压缩引擎、`src/presets/compressionPresets.ts` 算法参数与 `src/lib/threejsGuide.ts` 文档逻辑，不引入新第三方依赖。
