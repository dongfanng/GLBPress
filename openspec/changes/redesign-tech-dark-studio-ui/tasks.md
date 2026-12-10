# Tasks

## 1. 深灰黑科技感设计令牌与布局基础

- [x] 1.1 更新 `src/styles/theme.css`，定义深灰黑科技感底色、磨砂玻璃表面、微光描边、翡翠绿/荧光绿强调色与视口中心翡翠环境光晕变量，运行 `npm run build` 验证样式构建无报错
- [x] 1.2 更新 `src/styles/layout.css`，将顶栏微调为 `48px` 科技暗色风格（含发光「本地处理」状态点与磨砂分体「Three.js 加载指南」胶囊），优化左右侧边栏留白与自定义滚动条样式，确认桌面端 `100vh` 无页面级纵向滚动

## 2. 左右面板组件精细化与交互质感升级

- [x] 2.1 更新 `src/components/ControlPanel.tsx`、`src/styles/workbench.css` 与 `src/styles/controls.css`，实现 2×2 发光选中态快捷方案卡片、标签外置的量化精度折叠选择框、微渐变 Select、白色圆柄微动 Switch、荧光绿渐变轨道 Slider 及标题栏装饰图标（保留自定义徽章逻辑），运行 `npx vitest run tests/components/controlPanel.test.ts` 验证通过
- [x] 2.2 更新 `src/components/MetricsPanel.tsx` 与 `src/styles/workbench.css`，升级磨砂状态卡片与微光状态点、极细横线等宽模型数据表，以及翡翠渐变外发光「开始压缩」主 CTA 与暗色描边「下载 GLB」次按钮，运行 `npx vitest run tests/components/metrics.test.ts` 验证通过

## 3. 中央 3D 视口透视地面网格、双段工具栏与空态引导卡片

- [x] 3.1 在 `src/components/Viewport3D.tsx` 中实现基于自定义 `ShaderMaterial` 的边缘径向渐隐透视 3D 地面网格：空态采用对称俯视视角并仅单帧渲染（零连续 RAF 消耗），加载模型后自动贴合包围盒底面（`min.y`）并按模型尺寸自适应缩放，组件卸载时释放网格几何体与材质资源，运行 `npx tsc --noEmit` 验证类型无误
- [x] 3.2 更新 `src/components/Viewport3D.tsx` 与 `src/styles/viewport.css`：将右上角工具栏重构为「上传模型 / 更换模型」与「网格 | 线框」双段图标切换控件（带 `aria-pressed` 及空态按需重绘），左上角升级为磨砂翡翠微光切换器，空态引导卡片升级为外层磨砂实线框 + 内嵌发光虚线框 + 渐变微光上传图标与漫反射背光并保持卡片级点击热区
- [x] 3.3 修正 `tests/components/viewportUploadHitbox.test.ts` 读取 `src/styles/viewport.css`，并补充对「网格 | 线框」双段切换控件及空态双层引导卡片结构与热区的测试断言，运行 `npx vitest run tests/components/viewportUploadHitbox.test.ts` 验证通过

## 4. 移动端响应式适配与整体验证

- [x] 4.1 更新 `src/styles/responsive.css`，适配 `<= 960px` 与 `<= 640px` 视口下新增「网格」按钮后的工具栏紧凑排布、双层空态卡片尺寸及深灰黑面板分隔线，确保无横向溢出与控件遮挡
- [x] 4.2 运行全量测试与生产构建（`npm test` 与 `npm run build`），并在本地开发服务器对照 `docs/design/workbench-ui-reference.jpeg` 抽检桌面端与移动端视觉还原度、3D 透视地面网格显隐/贴底自适应、空态点击热区与上传/压缩/下载完整链路
