# 实施任务清单（Tasks）

## 1. 极简一屏布局与冗余文案清理

- [x] 1.1 重构 `src/App.tsx`：移除 `.page-heading`（`3D 工作台 / COMPRESS`、`让模型更轻，细节依旧。`、`WORKSPACE / 01`）、`<footer>`（`GLBPRESS © 2026`、`为更轻盈的 3D 体验而设计`）以及左栏重复装饰标题（`输入文件`、`导入模型`、`01`），改用极简 `44px` 顶栏 + 三栏满屏布局，并验证 `npx tsc --noEmit` 通过
- [x] 1.2 精简 `src/components/Dropzone.tsx`、`src/components/ControlPanel.tsx` 与 `src/components/MetricsPanel.tsx` 内的多余副标题与冗余说明，使已上传文件后的 `Dropzone` 收敛为紧凑文件卡片并保留拖拽/点击替换能力，验证组件编译无报错

## 2. 暗夜松绿 Studio（方案 C）主题与零滚动样式

- [x] 2.1 重写 `src/style.css`：在 `:root` 中定义暗夜松绿 Studio 语义色板（面板 `#0F1413`、控件 `#151D1B`、视口渐变 `#1E2926 -> #0F1514`、边框 `#24312E`、主字 `#ECFDF5`、主色 `#10B981`、高亮 `#34D399`），锁定根容器 `height: 100vh; overflow: hidden`、三栏网格 `280px minmax(0, 1fr) 280px`、指标数字 `tabular-nums`，并移除移动端窄屏媒体查询降级，验证 `npm run build` 成功
- [x] 2.2 调整 `src/components/Viewport3D.tsx`：将 `WebGLRenderer` 改为 `alpha: true` 且 `setClearColor(0x000000, 0)`、移除硬编码 `scene.background = new THREE.Color('#101720')`，使 3D 画布透出 `.viewport-shell` 暗夜松绿径向渐变，并统一悬浮工具栏的深色半透明与 `#10B981` 选中样式，验证 `npm run test` 与 `npm run build` 通过

## 3. 桌面端视觉与功能回归验证

- [x] 3.1 在开发服务器中以桌面端视口（`1280×720` 与 `1920×1080`）检查页面：确认整页无纵向滚动条、无冗余营销文案、配色符合暗夜松绿 Studio 方案 C、展开高级设置时仅左栏局部滚动，且上传 → 压缩 → `原模型`/`压缩后`与线框切换 → 下载全流程正常
