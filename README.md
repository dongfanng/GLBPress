# GLBPress

GLBPress 是一个在浏览器本地压缩和预览 GLB 模型的静态工作台。模型不上传到服务器；压缩在 Web Worker 中进行。

## 本地开发

需要 Node.js 20.19+ 或 22.12+ 及 npm。

```bash
npm install
npm run dev
```

打开命令输出中的本地地址。运行测试和生产构建：

```bash
npm run test
npm run build
npm run preview
```

构建输出位于 `dist/`。安装和构建前的脚本会将 Draco、Basis 转码器和 KTX2 编码器资源复制到 `public/wasm/`。

## 使用方式

选择或拖入一个自包含的 `.glb` 文件，选择压缩级别并点击“开始压缩”。完成后可以切换原模型与压缩后模型、查看线框和指标，或下载单个 GLB。大于 200 MB 的模型建议将最大纹理尺寸设置为 2048 或更低。

| 级别 | 几何 | 纹理 | 减面 |
| --- | --- | --- | --- |
| 高保真 | Meshopt | WebP，质量 90，原尺寸 | 关闭 |
| 均衡（默认） | Draco | WebP，质量 80，最大 2048 | 关闭 |
| 极致体积 | Draco | KTX2 ETC1S，质量 180，最大 1024 | 保留比例 60%，误差 0.01 |

高级设置可调整几何算法、减面、纹理格式、最大尺寸和质量。KTX2 编码按需加载并在 Worker 中单线程运行；大纹理可能需要较长时间，可随时取消。法线贴图使用线性 UASTC 编码保护方向信息。WebP 编码依赖浏览器的 `OffscreenCanvas` 和 WebP 支持。

## Cloudflare Pages 部署

1. 将项目连接至 Cloudflare Pages。
2. 设置构建命令为 `npm run build`，输出目录为 `dist`。
3. 部署生成的静态文件。`public/_headers` 会复制为 `dist/_headers`，提供 `Cross-Origin-Opener-Policy: same-origin` 和 `Cross-Origin-Embedder-Policy: require-corp`；WASM 资源从同源 `wasm/` 路径加载。

开发服务器也配置了相同的跨源隔离响应头。部署在子路径时，按需设置 Vite 的 `base`，并确保静态资源和 WASM 资源随构建产物一起部署。
