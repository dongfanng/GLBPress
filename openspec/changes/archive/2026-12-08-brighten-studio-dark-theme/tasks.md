# Tasks

## 1. 工作台柔和深灰绿主题变量与控件配色提亮

- [x] 1.1 更新 `src/style.css` 中 `:root` 核心主题变量为柔和深灰绿 Studio 色板（`--bg-panel`/`--background: #18211F`、`--bg-control`/`--card`/`--popover`/`--secondary: #212D2A`、`--muted`/`--accent: #283733`、`--border-subtle`/`--border`/`--input: #354843`、`--text-primary`/`--foreground: #F0FDF7`、`--text-muted`/`--muted-foreground: #A7C0B8`、`--bg-viewport: radial-gradient(circle at 50% 45%, #2D3D39 0%, #1C2724 100%)`），并补充 `--bg-surface-hover: #2B3B37`、`--bg-surface-active: #1E463A`、`--border-hover: #4B6A61` 语义变量；验证所有面板、卡片与边框在桌面端和移动端呈现出清晰的明度层级。
- [x] 1.2 收敛 `src/style.css` 中散落的近黑色硬编码色值（顶栏/分体按钮、视口悬浮工具栏、空态上传卡片、拖拽毛玻璃浮层、Toast/Notice 提示与表单/模板卡片的悬停和激活底色），替换为上述语义变量与匹配的新半透明色值；同步将过暗次级文字（如 `#526b62`）替换为 `var(--text-muted)`、将 `.viewport-empty-subtitle` 透明度提升至 `0.92`、将 `button:disabled` 透明度提升至 `0.52`，验证无局部残留近黑色块且弱态文本清晰可读。

## 2. 3D 视口环境补光优化

- [x] 2.1 更新 `src/components/Viewport3D.tsx` 中的 Three.js 场景灯光配置：将 `HemisphereLight` 调整为 `new THREE.HemisphereLight(0xffffff, 0x6b7f7b, 2.2)`，主方向光调整为 `DirectionalLight(0xffffff, 2.4)` 位于 `(5, 8, 6)`，并新增背侧柔和补光 `DirectionalLight(0xdff5ee, 1.1)` 位于 `(-5, 3, -4)`；验证加载并旋转 GLB 模型时背光面与底部细节清晰通透且不破坏 PBR 材质原色。

## 3. 构建与综合验收

- [x] 3.1 运行 `npm run build` 验证 TypeScript 类型检查与 Vite 生产构建通过，并在浏览器中检查空态视口、拖拽浮层、左右面板控件及加载 GLB 模型后的整体明度与对比度符合规格要求。
