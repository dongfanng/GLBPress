# GLBPress 压缩模型 Three.js 接入指南

本文档面向开发者与 AI 编程智能体（Cursor / Claude Code / Antigravity 等），用于快速识别经过 **GLBPress** 压缩的 `.glb` 模型所启用的 glTF 扩展，并在 Three.js 项目中按需配置对应的解码器。

> **核心原则**：由于同一项目可能包含多种不同压缩方式的 `.glb` 模型，请先运行下方检查脚本确认目标模型实际使用的扩展，再**仅启用所需的解码器**，避免引入多余依赖或遗漏必需配置。

---

## 1. 检查模型的压缩方式（零依赖）

`.glb` 是 glTF 2.0 的二进制容器，其文件头紧跟着明文 JSON 块。无需安装任何额外依赖，直接在项目目录运行以下 Node.js 命令即可查看任意 `.glb` 文件启用的扩展：

```bash
node -e "
const fs = require('fs');
const file = process.argv[1];
const buf = fs.readFileSync(file);
if (buf.toString('utf8', 0, 4) !== 'glTF') throw new Error('Not a valid GLB file');
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
console.log(JSON.stringify({
  file,
  extensionsUsed: gltf.extensionsUsed || [],
  extensionsRequired: gltf.extensionsRequired || [],
}, null, 2));
" path/to/model.glb
```

将 `path/to/model.glb` 替换为目标模型路径即可输出 `extensionsUsed` 和 `extensionsRequired`。

---

## 2. 扩展与 Three.js 解码方案对照表

根据上一步输出的扩展名称，查阅下表选择所需的 Three.js 配置：

| glTF 扩展名 | 对应 GLBPress 选项 | Three.js 所需配置 | 是否需要静态解码器文件 |
| --- | --- | --- | --- |
| `KHR_draco_mesh_compression` | 几何算法：`Draco` | `DRACOLoader` + `gltfLoader.setDRACOLoader(...)` | **是**（Draco WASM/JS） |
| `EXT_meshopt_compression` | 几何算法：`Meshopt` | `MeshoptDecoder` + `gltfLoader.setMeshoptDecoder(...)` | **否**（直接 ES Module 导入） |
| `KHR_texture_basisu` | 纹理格式：`KTX2 (ETC1S / UASTC)` | `KTX2Loader` + `detectSupport(renderer)` + `gltfLoader.setKTX2Loader(...)` | **是**（Basis Transcoder WASM/JS） |
| `KHR_mesh_quantization` | 几何算法：`Quantize`（或 Meshopt 附带） | Three.js `GLTFLoader` 原生支持，**无需额外配置** | **否** |
| `EXT_texture_webp` | 纹理格式：`WebP` | 现代浏览器与 `GLTFLoader` 原生支持，**无需额外配置** | **否** |

> 如果 `extensionsUsed` 为空，或仅包含 `KHR_mesh_quantization`、`EXT_texture_webp`，直接使用标准 `GLTFLoader` 替换模型文件即可，无需任何额外解码器。

---

## 3. 准备解码器静态资源（仅 Draco / KTX2 需要）

**无需从外部网站下载二进制文件**。只要项目已安装 `three`，官方 npm 包内已经自带与当前 `three` 版本完全匹配的解码器文件，直接从本地 `node_modules` 拷贝到项目的静态资源目录（如 Vite / Next.js 的 `public/`）即可：

- **Draco 解码器来源**：`node_modules/three/examples/jsm/libs/draco/gltf/`
  - 拷贝到项目静态目录，例如：`public/draco/`
- **Basis / KTX2 转码器来源**：`node_modules/three/examples/jsm/libs/basis/`
  - 拷贝到项目静态目录，例如：`public/basis/`
- **Meshopt 解码器**：无需拷贝静态文件，直接从 `three/examples/jsm/libs/meshopt_decoder.module.js` 导入。

> 建议智能体在拷贝前先确认项目本地 `node_modules/three/examples/jsm/libs/` 实际目录结构，并可按需将其加入项目的 `postinstall` / `prebuild` 脚本中，保证升级 `three` 后解码器版本始终同步。

示例拷贝命令（macOS / Linux）：

```bash
mkdir -p public/draco public/basis
cp -r node_modules/three/examples/jsm/libs/draco/gltf/* public/draco/
cp -r node_modules/three/examples/jsm/libs/basis/* public/basis/
```

示例拷贝命令（Windows PowerShell）：

```powershell
New-Item -ItemType Directory -Force public/draco, public/basis | Out-Null
Copy-Item node_modules/three/examples/jsm/libs/draco/gltf/* public/draco/
Copy-Item node_modules/three/examples/jsm/libs/basis/* public/basis/
```

---

## 4. Three.js 完整加载示例

请根据第 1 步检测出的扩展，**仅保留对应区块的 Loader 配置**：

```ts
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// 仅当包含 KHR_draco_mesh_compression 时引入：
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
// 仅当包含 EXT_meshopt_compression 时引入：
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
// 仅当包含 KHR_texture_basisu 时引入：
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

export function createGLTFLoader(renderer: THREE.WebGLRenderer) {
  const baseUrl = import.meta.env?.BASE_URL ?? '/';
  const loader = new GLTFLoader();

  // 1) Draco 几何压缩 (KHR_draco_mesh_compression)
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(`${baseUrl}draco/`);
  loader.setDRACOLoader(dracoLoader);

  // 2) Meshopt 几何压缩 (EXT_meshopt_compression)
  loader.setMeshoptDecoder(MeshoptDecoder);

  // 3) KTX2 / Basis 纹理压缩 (KHR_texture_basisu: ETC1S / UASTC)
  const ktx2Loader = new KTX2Loader();
  ktx2Loader.setTranscoderPath(`${baseUrl}basis/`);
  ktx2Loader.detectSupport(renderer); // 必须在 load() 之前调用
  loader.setKTX2Loader(ktx2Loader);

  return {
    loader,
    dispose() {
      dracoLoader.dispose();
      ktx2Loader.dispose();
    },
  };
}
```

### 使用示例

```ts
const { loader, dispose } = createGLTFLoader(renderer);

loader.load('/models/your-model_web-standard.glb', (gltf) => {
  scene.add(gltf.scene);
});

// 组件或场景卸载时释放 Worker 资源
// dispose();
```

---

## 5. 常见注意事项

1. **路径末尾斜杠**：`setDecoderPath` 与 `setTranscoderPath` 必须以 `/` 结尾（例如 `'/draco/'`、`'/basis/'`），否则拼接 `.wasm` 文件名时会 404。
2. **`detectSupport(renderer)` 不可遗漏**：使用 `KTX2Loader` 时，必须在调用 `loader.load(...)` 之前执行 `ktx2Loader.detectSupport(renderer)`，以检测当前 GPU 支持的纹理压缩格式。
3. **子路径部署**：如果项目部署在非根路径（如 GitHub Pages），请使用构建工具的基础路径（如 Vite 的 `import.meta.env.BASE_URL`）拼接解码器目录。
4. **资源释放**：在 SPA / React 组件卸载时调用 `dracoLoader.dispose()` 与 `ktx2Loader.dispose()`，避免 Web Worker 泄漏。
5. **React Three Fiber (R3F) 用户**：可在 `useGLTF(url, dracoPath, meshopt, extendLoader)` 的回调中按相同规则挂载 `KTX2Loader` 与 `MeshoptDecoder`。
