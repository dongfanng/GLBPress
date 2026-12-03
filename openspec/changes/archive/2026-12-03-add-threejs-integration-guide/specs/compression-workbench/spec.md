# Spec Delta

## ADDED Requirements

### Requirement: 顶栏右上角 Three.js 接入说明复制与下载
系统 SHALL 在工作台顶栏右上角提供「Three.js 接入说明」静态 Markdown 文档的直接操作入口，仅包含「复制说明」与「下载 `.md`」两项操作，不引入下拉菜单或下载区重复入口，且在桌面端保持 `44px` 顶栏高度与暗夜松绿深色视觉一致。

#### Scenario: 一键复制 Three.js 接入说明到剪贴板
- **WHEN** 用户点击顶栏右上角的复制说明按钮
- **THEN** 系统将完整静态的 Three.js 接入指南 Markdown 文本写入系统剪贴板，并在按钮上展示短暂的成功反馈（如“已复制”状态）；若剪贴板写入失败则回退复制方案或提示失败状态

#### Scenario: 本地下载 Three.js 接入说明 Markdown 文件
- **WHEN** 用户点击顶栏右上角的下载说明按钮
- **THEN** 浏览器本地触发下载一个 `.md` 文件（如 `glbpress-threejs-guide.md`），其内容与一键复制的静态 Markdown 文档完全一致

#### Scenario: 未上传模型与压缩后均可使用顶栏说明入口
- **WHEN** 用户在尚未上传 `.glb` 文件、压缩执行中或压缩完成后的任意阶段查看顶栏右上角
- **THEN** 复制与下载说明按钮始终保持可用且位置稳定，不因压缩完成而出现额外的状态高亮或在右侧结果区重复展示

### Requirement: 静态 Three.js 接入指南文档内容完整性
系统提供的静态 Three.js 接入指南 Markdown 文档 SHALL 完整覆盖 GLBPress 支持的所有压缩输出格式，并指导用户或 AI 智能体先检测目标 `.glb` 文件实际使用的 glTF 扩展，再按需配置对应的 Three.js 解码器。

#### Scenario: 文档包含零依赖 GLB 压缩方式检查指引
- **WHEN** 开发者或 AI 智能体阅读复制或下载得到的 Markdown 文档
- **THEN** 文档包含可直接执行的零依赖检查脚本或步骤，用于解析 `.glb` 文件头 JSON 块中的 `extensionsUsed` 与 `extensionsRequired` 字段，以准确判断模型采用了哪些压缩扩展

#### Scenario: 文档覆盖全部 GLBPress 输出扩展与 Three.js 配置方案
- **WHEN** 开发者或 AI 智能体依据检测结果查阅文档
- **THEN** 文档提供 `KHR_draco_mesh_compression`（Draco）、`EXT_meshopt_compression`（Meshopt）、`KHR_texture_basisu`（KTX2 / ETC1S / UASTC）、`KHR_mesh_quantization`（Quantize）与 `EXT_texture_webp`（WebP）的完整对照说明，以及对应的 `DRACOLoader`、`MeshoptDecoder`、`KTX2Loader`（含 `detectSupport(renderer)`）加载示例

#### Scenario: 文档指引从用户本地 three 依赖获取解码器资源
- **WHEN** 开发者或 AI 智能体需要部署 Draco 或 Basis/KTX2 解码器静态资源
- **THEN** 文档明确说明从用户项目已安装的 `node_modules/three/examples/jsm/libs/` 拷贝对应解码器文件到静态资源目录，不引导用户从 GLBPress 页面下载二进制解码器文件
