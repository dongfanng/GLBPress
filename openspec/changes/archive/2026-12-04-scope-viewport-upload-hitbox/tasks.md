# Tasks

## 1. 空态视口引导卡片结构与点击热区收敛

- [x] 1.1 重构 `src/components/Viewport3D.tsx` 中的空态占位节点：将外层 `.viewport-placeholder` 改为纯居中布局容器（移除其上的 `onClick`、`role="button"`、`tabIndex` 与 `onKeyDown`），在内层新增原生 `<button type="button" className="viewport-empty-card" onClick={openPicker}>` 承载上传图标、主标题「上传 GLB 模型，开始预览」与副标题「点击选择本地文件，或直接拖入 .glb」，并验证点击卡片及按下 `Enter`/`Space` 可触发文件选择、点击卡片外视口空白区域不触发文件选择
- [x] 1.2 更新 `src/style.css` 中 `.viewport-placeholder` 与新增 `.viewport-empty-card` 样式：设置外层 `.viewport-placeholder` 为 `pointer-events: none` 与默认指针，为 `.viewport-empty-card` 配置 `pointer-events: auto`、紧凑圆角边框、暗夜松绿半透明底色、上传图标徽标以及 `:hover` / `:focus-visible` 高亮反馈，并验证鼠标仅在卡片与顶部工具栏按钮上变为 `pointer`、移至周围空白画布恢复常规指针

## 2. 全链路上传交互与构建回归检查

- [x] 2.1 运行 `npm run build` 与 `npm test`，并在浏览器中联合验证右上角「上传模型 / 更换模型」按钮、全视口 `.glb` 拖拽毛玻璃浮层与非 `.glb` 错误提示均保持正常工作且无构建或测试回归

## Workflow follow-up

- 实现并验收完成后，先将 delta specs 同步至主规格（`openspec/specs/`），再归档本次变更。
