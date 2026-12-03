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
系统 SHALL 支持可配置的几何压缩算法（`draco`、`meshopt`、`quantize` 或 `none`）以及可选的单目标网格简化（目标比例 `ratio` 介于 0 到 1 之间，支持误差阈值配置），并在处理过程中自动清理未引用资源与去重访问器。

#### Scenario: 仅执行 Draco 几何压缩且不减面
- **WHEN** 压缩配置选择几何算法 `draco` 且关闭网格简化
- **THEN** 输出的 GLB 声明 `KHR_draco_mesh_compression` 扩展并保留原始三角形拓扑结构

#### Scenario: 在几何压缩前执行可选网格简化
- **WHEN** 压缩配置开启网格简化且目标比例小于 `1.0`
- **THEN** 引擎先执行顶点焊接（weld），再按目标比例简化网格，最终输出单个三角形面数减少后的 GLB

### Requirement: 浏览器原生 WebP 纹理转码与分辨率缩放
系统 SHALL 支持将内嵌纹理转码为 WebP 格式，并在纹理尺寸超过配置的最大分辨率上限（`maxTextureSize`）时按原始宽高比进行等比缩小。

#### Scenario: 将超大纹理缩放并转码为 WebP
- **WHEN** GLB 包含一张 `4096x4096` 的 PNG 纹理，且配置纹理格式为 `webp`、`maxTextureSize` 为 `2048`
- **THEN** 输出的 GLB 内嵌一张 `2048x2048` 的 `image/webp` 纹理并声明 `EXT_texture_webp` 扩展

#### Scenario: 选择保持原样时不改动纹理
- **WHEN** 纹理格式配置为 `keep` 且未限制最大分辨率
- **THEN** 内嵌纹理保持原有的编码格式与分辨率不变

### Requirement: 按需懒加载 KTX2（ETC1S 与 UASTC）纹理编码
系统 SHALL 支持通过同源托管的按需加载 WebAssembly 模块，将内嵌纹理编码为 `etc1s` 或 `uastc` 模式的 KTX2 容器，并在输出 GLB 中声明 `KHR_texture_basisu` 扩展。

#### Scenario: 选择 WebP 时不加载 KTX2 编码器
- **WHEN** 用户选择纹理格式为 `webp` 或 `keep` 执行压缩
- **THEN** 引擎完成整个压缩流程且不请求任何 KTX2 编码器 WebAssembly 资源

#### Scenario: 按需将纹理编码为 KTX2 ETC1S 或 UASTC
- **WHEN** 用户选择纹理格式为 `etc1s` 或 `uastc` 执行压缩
- **THEN** 引擎按需加载同源 KTX2 编码器 WASM 模块，逐张将符合条件的纹理编码为 `image/ktx2`，挂载 `KHR_texture_basisu` 扩展，并持续上报逐张编码进度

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
