# Tasks

## 1. 工作台布局与视口上传迁移

- [x] 1.1 移除 `src/App.tsx` 左侧配置栏中的 `Dropzone` 与分隔线，将 `onFile` 回调传入 `Viewport3D` 并确认左栏仅保留压缩设置面板
- [x] 1.2 在 `src/components/Viewport3D.tsx` 中集成文件选择器、空态点击引导与右上角「上传模型 / 更换模型」按钮，并验证 `.glb` 后缀校验与大文件提示正常显示

## 2. 拖拽触发毛玻璃面板与样式

- [x] 2.1 重构 `src/components/Dropzone.tsx` 为居中毛玻璃拖拽浮层（三卡错落图标 + 新增/替换文案），确认仅在拖拽态渲染
- [x] 2.2 在 `src/components/Viewport3D.tsx` 中监听窗口级文件拖拽事件（`dragenter`/`dragover`/`dragleave`/`drop`/`dragend`/`blur`），验证拖入显示、离开或释放自动隐藏
- [x] 2.3 更新 `src/style.css` 添加毛玻璃背景、卡片倾斜渐变与淡入动画样式，并验证与暗夜松绿主题一致

## 3. 构建与测试验证

- [x] 3.1 运行 `npm run build` 与 `npm test`，确认 TypeScript 类型检查、Vite 构建与全部单元测试通过

## Workflow follow-up

- 确认交互与视觉效果满意后，可执行 `openspec-archive-change` 归档变更并同步主规格。
