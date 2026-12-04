# glb-compression-engine Specification

## Purpose

在用户浏览器本地完成二进制 glTF（GLB）三维资产的解析、几何压缩、可选网格简化与纹理重编码（WebP 与 KTX2），全程不上传至远程服务器，并通过内存受控策略兼容几百 MB 级别的大型模型。

## Requirements

### Requirement: 浏览器本地后台线程处理 GLB
系统 MUST 完全在用户浏览器的后台工作线程中完成 GLB 的解析、变换与二进制序列化，确保资产数据不离开本地设备且主线程 UI 保持流畅响应。

#### Scenario: 无网络上传完成有效 GLB 压缩
- **WHEN** 用户提交一个有效的 `.glb` 文件执行压缩
- **THEN** 引擎在后台 Worker 中本地处理该二进制数据并返回压缩后的 `.glb` 二进制结果，期间不向任何远程服务器上传模型文件

#### Scenario: 拦截无效或损坏的输入文件
- **WHEN** 用户提交非 GLB 格式或已损坏的二进制文件
- **THEN** 引擎中止处理并返回结构化错误信息，不会导致页面崩溃

### Requirement: 几何压缩与可选单目标网格简化
系统 SHALL 支持可配置的几何压缩算法（`draco`、`meshopt`、`quantize` 或 `none`）以及可选的单目标网格简化（目标比例 `ratio` 介于 0 到 1 之间，支持误差阈值配置），并在处理过程中自动清理未引用资源、去重访问器以及源文档残留的旧几何压缩扩展（如 `KHR_draco_mesh_compression`、`EXT_meshopt_compression`），确保二次压缩或切换为 `none` 时输出结果仅包含目标配置所需的扩展。

#### Scenario: 仅执行 Draco 几何压缩且不减面
- **WHEN** 压缩配置选择几何算法 `draco` 且关闭网格简化
- **THEN** 输出的 GLB 声明 `KHR_draco_mesh_compression` 扩展并保留原始三角形拓扑结构

#### Scenario: 在几何压缩前执行可选网格简化
- **WHEN** 压缩配置开启网格简化且目标比例小于 `1.0`
- **THEN** 引擎先执行顶点焊接（weld），再按目标比例简化网格，最终输出单个三角形面数减少后的 GLB

#### Scenario: 对已压缩模型切换为保持原样或更换几何算法
- **WHEN** 输入的 GLB 已声明 `KHR_draco_mesh_compression` 或 `EXT_meshopt_compression` 扩展，且用户选择几何算法 `none` 或另一种几何压缩算法重新压缩
- **THEN** 引擎先移除源文档上残留的旧几何压缩扩展，再仅应用本次配置对应的几何变换，输出中不再残留旧算法扩展

### Requirement: 浏览器原生 WebP 纹理转码与分辨率缩放
系统 SHALL 支持将内嵌非 KTX2 纹理按当前配置的质量参数转码为 WebP 格式，并在纹理尺寸超过配置的最大分辨率上限（`maxTextureSize`）时按原始宽高比进行等比缩小；对于源文档中已有的 `image/webp` 纹理同样按当前质量与尺寸配置重新编码，而对于已有的 `image/ktx2` 纹理则安全跳过以避免浏览器解码失败。

#### Scenario: 将超大纹理缩放并转码为 WebP
- **WHEN** GLB 包含一张 `4096x4096` 的 PNG 纹理，且配置纹理格式为 `webp`、`maxTextureSize` 为 `2048`
- **THEN** 输出的 GLB 内嵌一张 `2048x2048` 的 `image/webp` 纹理并声明 `EXT_texture_webp` 扩展

#### Scenario: 对已有 WebP 纹理按新质量参数重新编码
- **WHEN** GLB 包含一张尺寸未超过 `maxTextureSize` 的 `image/webp` 纹理，且用户调整 `quality` 后执行 `webp` 压缩
- **THEN** 引擎使用新的质量参数重新编码该纹理，而非因格式已是 WebP 而直接跳过

#### Scenario: 输入包含已有 KTX2 纹理时安全跳过
- **WHEN** GLB 包含 `image/ktx2` 纹理，且配置纹理格式为 `webp`
- **THEN** 引擎跳过该 KTX2 纹理的浏览器图像解码并保留原纹理数据与 `KHR_texture_basisu` 扩展，不抛错中止压缩

#### Scenario: 选择保持原样时不改动纹理
- **WHEN** 纹理格式配置为 `keep` 且未限制最大分辨率
- **THEN** 内嵌纹理保持原有的编码格式与分辨率不变

### Requirement: 按需懒加载 KTX2（ETC1S 与 UASTC）纹理编码
系统 SHALL 支持通过同源托管的按需加载 WebAssembly 模块，将内嵌非 KTX2 纹理编码为 `etc1s` 或 `uastc` 模式的 KTX2 容器，并在输出 GLB 中声明 `KHR_texture_basisu` 扩展；编码时 SHALL 仅对 sRGB 颜色贴图（`baseColorTexture`、`emissiveTexture`）启用感知编码与 sRGB 传输标记，其余线性数据贴图（如法线、金属粗糙度、环境光遮蔽贴图）按线性空间编码，且对已有 `image/ktx2` 纹理安全跳过并在转换后清理不再使用的旧纹理扩展。

#### Scenario: 选择 WebP 时不加载 KTX2 编码器
- **WHEN** 用户选择纹理格式为 `webp` 或 `keep` 执行压缩
- **THEN** 引擎完成整个压缩流程且不请求任何 KTX2 编码器 WebAssembly 资源

#### Scenario: 按需将纹理编码为 KTX2 ETC1S 或 UASTC
- **WHEN** 用户选择纹理格式为 `etc1s` 或 `uastc` 执行压缩
- **THEN** 引擎按需加载同源 KTX2 编码器 WASM 模块，逐张将符合条件的纹理编码为 `image/ktx2`，挂载 `KHR_texture_basisu` 扩展，并持续上报逐张编码进度

#### Scenario: 区分 sRGB 颜色贴图与线性数据贴图进行 KTX2 编码
- **WHEN** GLB 同时包含 `baseColorTexture` 与 `metallicRoughnessTexture`（或 `occlusionTexture`、`normalTexture`）并执行 KTX2 编码
- **THEN** `baseColorTexture` 以 sRGB 感知模式编码，`metallicRoughnessTexture`、`occlusionTexture` 与 `normalTexture` 均以线性非 sRGB 模式编码（不设置 sRGB 传输标记）

#### Scenario: 输入已含 KTX2 纹理并执行 KTX2 压缩时安全跳过
- **WHEN** GLB 已包含 `image/ktx2` 纹理且用户再次执行 `etc1s` 或 `uastc` 压缩
- **THEN** 引擎安全跳过已有 KTX2 纹理并正常上报进度，同时清理转换后不再使用的 `EXT_texture_webp` 扩展

#### Scenario: 在不同跨源隔离环境中单线程编码
- **WHEN** 当前浏览器运行环境启用或未启用跨源隔离（包括 `SharedArrayBuffer` 不可用时）
- **THEN** KTX2 编码器始终在后台 Worker 内以单线程模式正常完成压缩，不依赖 `SharedArrayBuffer`

### Requirement: 内存受控处理、进度上报与任务取消
系统 SHALL 逐张串行处理纹理并在每张编码完成后立即释放中间解码图像缓冲，避免单次输出流程中多余的整文档克隆，并在全流程中上报阶段进度；同时支持随时取消正在运行的压缩任务。

#### Scenario: 压缩过程中上报有序阶段进度
- **WHEN** 一次 GLB 压缩任务执行时
- **THEN** 引擎按顺序上报解析、清理/简化、逐张纹理编码、几何压缩与二进制序列化阶段的进度事件

#### Scenario: 取消进行中的压缩任务
- **WHEN** 用户取消当前正在运行的压缩任务，或在任务未完成时启动新的压缩任务
- **THEN** 引擎终止前一个任务并释放相关内存后再启动新任务
