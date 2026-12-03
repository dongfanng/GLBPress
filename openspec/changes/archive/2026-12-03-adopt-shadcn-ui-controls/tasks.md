# 实施任务清单（Tasks）

## 1. shadcn/ui 基础设施与暗夜松绿主题映射

- [x] 1.1 在 `tsconfig.json` 与 `vite.config.ts` 中配置 `@/* -> ./src/*` 路径别名，安装 `lucide-react`、`clsx`、`tailwind-merge`、`class-variance-authority` 及 8 个组件所需的 `@radix-ui/react-*` 依赖，新增 `src/lib/utils.ts`（`cn` 工具函数），并验证 `npm install` 与 `npx tsc --noEmit` 通过
- [x] 1.2 在 `src/components/ui/` 下按需实现 8 个基础组件（`button.tsx`、`select.tsx`、`slider.tsx`、`switch.tsx`、`collapsible.tsx`、`progress.tsx`、`badge.tsx`、`separator.tsx`），并在 `src/style.css` 中通过 `@theme inline` 完成「暗夜松绿 Studio」语义 Token 映射，验证 `npx tsc --noEmit` 通过

## 2. 工作台组件迁移至 shadcn/ui

- [x] 2.1 迁移 `src/components/ControlPanel.tsx` 与 `src/components/Dropzone.tsx`：用 `Collapsible`、`Select`、`Slider`、`Switch`、`Badge`、`Separator` 与 `lucide-react` 图标替换原生表单控件和字符符号，验证类型检查与组件渲染无报错
- [x] 2.2 迁移 `src/components/MetricsPanel.tsx`、`src/components/Viewport3D.tsx` 工具栏与 `src/App.tsx` 顶栏：用 `Button`、`Progress`、`Switch`、`Separator` 与 `lucide-react` 图标统一深色视觉风格，同时保持 `h-screen overflow-hidden` 零纵向滚动与透明径向视口背景不变，验证 `npm run test` 与 `npm run build` 通过

## 3. 桌面端视觉与交互验收

- [x] 3.1 在开发服务器中以桌面端视口（`1280×720` 与 `1920×1080`）完成验收：确认无页面级纵向滚动条、高级设置内 `Select` 下拉浮层不被裁切、`Slider`/`Switch`/`Progress`/`Button` 均呈现统一暗夜松绿主题，且上传 → 压缩 → `原模型`/`压缩后`与线框切换 → 下载全流程正常
