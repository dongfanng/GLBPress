# Tasks

## 1. 改为固定双区「左复制 + 右下载」分体胶囊按钮

- [x] 1.1 更新 `src/App.tsx` 中 `.header-guide` 结构：左半主按钮点击调用 `handleCopyGuide`（显示 `Three.js 指南` 与复制/状态图标，2 秒内展示「已复制」/「复制失败」），右半次按钮常驻下载图标并点击调用 `downloadThreejsGuide`，确认无按钮嵌套且无障碍属性完整
- [x] 1.2 更新 `src/style.css` 中 `.header-guide` 相关样式：实现固定宽度双区暗夜松绿分体胶囊（左稍亮、右稍深底色差，左半固定 `min-width` 防止反馈态抖动），中间添加清晰的浅色竖向分隔线（`rgba(236, 253, 245, 0.2)`），确认悬停与复制反馈期间左侧「本地处理」完全不发生位移

## 2. 构建与回归验证

- [x] 2.1 运行 `npm run build` 与 `npm test`，确认 TypeScript 类型检查、Vite 生产构建及全部单元测试通过
