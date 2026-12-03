# Tasks

## 1. 静态 Three.js 接入指南文档与导出模块

- [x] 1.1 创建静态指南文档 `src/docs/threejs-guide.md`，覆盖零依赖 GLB 文件头扩展检测脚本（读取 `extensionsUsed` / `extensionsRequired`）、GLBPress 全部输出扩展（`KHR_draco_mesh_compression`、`EXT_meshopt_compression`、`KHR_texture_basisu`、`KHR_mesh_quantization`、`EXT_texture_webp`）与 Three.js 配置对照表、从用户项目 `node_modules/three/examples/jsm/libs/` 拷贝 Draco/Basis 解码器的步骤，以及完整加载示例代码与常见注意事项；验证方法：逐项核对文档包含上述 5 类扩展、检测脚本及本地 `node_modules/three` 解码器路径指引。
- [x] 1.2 创建 `src/lib/threejsGuide.ts` 通过 Vite `?raw` 封装导出 `THREEJS_GUIDE_FILENAME`、`THREEJS_GUIDE_MARKDOWN` 及剪贴板复制/Markdown 下载辅助函数，并补充单元测试 `tests/lib/threejsGuide.test.ts` 验证文档关键内容完整性与导出文件名格式；验证方法：运行 `npx vitest run tests/lib/threejsGuide.test.ts` 通过。

## 2. 顶栏右上角复制与下载入口实现

- [x] 2.1 在 `src/App.tsx` 顶栏 `.topbar` 右侧新增「复制 Three.js 指南」与「下载 `.md`」紧凑双按钮（无下拉菜单、无下载区重复入口或压缩完成高亮），点击复制展示 `2000ms` 的“已复制”状态反馈（失败时走回退方案或失败反馈），点击下载触发 `glbpress-threejs-guide.md` 本地下载；验证方法：运行 `npm run build` 无 TypeScript/Vite 构建错误。
- [x] 2.2 在 `src/style.css` 中补充 `.header-guide` 及顶栏紧凑按钮样式，严格匹配暗夜松绿 Studio 深色主题色板并保持 `44px` 顶栏高度与 `flex-shrink: 0` 不挤压布局；验证方法：在 `>= 1280px` 桌面端视口检查顶栏高度、深色样式、长文件名截断与复制/下载按钮状态切换。

## 3. 集成验证

- [x] 3.1 运行全量测试与生产构建（`npm test` 与 `npm run build`），确认所有现有与新增测试通过、构建产物无报错且文档中提供的 GLB 检查脚本可在本地 Node.js 环境直接执行。
