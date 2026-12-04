# Spec Delta

## MODIFIED Requirements

### Requirement: 上传与压缩后 GLB 的交互式 3D 渲染
系统 SHALL 在交互式 3D 视口中渲染加载的 GLB 模型，提供轨道旋转、平移、缩放控制与包围盒自动居中构图，完整支持解码 Draco、Meshopt、WebP 以及 KTX2（Basis Universal）纹理，并在统计原始模型纹理数量时按图像源去重以与后台压缩引擎口径一致；在未加载模型或页面处于后台不可见状态时，视口 SHALL 暂停连续帧渲染循环以降低空闲资源消耗。

#### Scenario: 上传模型后自动居中构图
- **WHEN** 一个有效的 GLB 文件加载到工作台
- **THEN** 3D 视口将模型居中渲染于画面中，并启用轨道旋转、缩放与平移交互

#### Scenario: 渲染经 Draco 与 KTX2 压缩后的输出模型
- **WHEN** 压缩任务完成并输出包含 Draco 几何与 KTX2（ETC1S 或 UASTC）纹理的 GLB
- **THEN** 3D 视口使用同源托管的解码器正确解码并渲染压缩后模型，无纹理缺失或渲染报错

#### Scenario: 原始模型纹理统计按图像源去重
- **WHEN** 加载的 GLB 中同一张图像被多个材质或纹理采样器引用
- **THEN** 3D 视口上报的原始纹理数量按唯一图像源去重计数，与后台压缩引擎统计的原始纹理数量一致

#### Scenario: 无模型或页面不可见时暂停空闲渲染循环
- **WHEN** 视口尚未加载模型，或浏览器标签页切换到后台（`document.hidden` 为 `true`）
- **THEN** 视口暂停连续的 `requestAnimationFrame` 渲染循环；当模型加载完成或页面恢复可见时自动恢复渲染
