# Spec Delta: compression-workbench

## MODIFIED Requirements

### Requirement: 顶栏右上角 Three.js 接入说明复制与下载
系统 SHALL 在工作台顶栏右上角提供单个固定宽度的分体胶囊入口承载「Three.js 接入说明」静态 Markdown 文档的复制与下载能力：左半主区域点击直接复制 Markdown 文本，右半次区域点击直接下载 `.md` 文件，两区之间以清晰的浅色竖线和轻微底色差分隔；交互过程不引起左侧「本地处理」标识位移，不引入下拉菜单或下载区重复入口，且保持 `44px` 顶栏高度与暗夜松绿深色视觉一致。

#### Scenario: 一键复制 Three.js 接入说明到剪贴板
- **WHEN** 用户直接点击顶栏右上角 Three.js 指南分体按钮的左半主区域
- **THEN** 系统将完整静态的 Three.js 接入指南 Markdown 文本写入系统剪贴板，并在左半区域展示短暂的成功反馈（如绿色对勾与“已复制”状态），同时不引起左侧「本地处理」标识位移；若剪贴板写入失败则回退复制方案或提示失败状态

#### Scenario: 本地下载 Three.js 接入说明 Markdown 文件
- **WHEN** 用户点击顶栏右上角 Three.js 指南分体按钮的右半下载图标区域
- **THEN** 浏览器本地触发下载一个 `.md` 文件（如 `glbpress-threejs-guide.md`），其内容与一键复制的静态 Markdown 文档完全一致

#### Scenario: 未上传模型与压缩后均可使用顶栏说明入口
- **WHEN** 用户在尚未上传 `.glb` 文件、压缩执行中或压缩完成后的任意阶段查看顶栏右上角
- **THEN** Three.js 指南分体入口始终保持可用且位置稳定，不因压缩完成而出现额外的状态高亮或在右侧结果区重复展示
