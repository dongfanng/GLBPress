# Proposal

## Why

当前 GLB 文件拖拽上传框占据左侧配置栏顶部较大空间，导致左侧「压缩设置」与「高级设置」可用垂直空间受限；同时中央 3D 视口在空态与文件拖入时缺乏更直观的交互引导。将拖拽上传交互迁移至中央 3D 视口，既能释放左侧栏空间，也能在检测到文件拖拽时以毛玻璃浮层提供清晰的视觉反馈。

## What Changes

- 移除左侧配置栏顶部的固定拖拽上传区域及分隔线，使左侧栏专注承载压缩预设与高级参数设置。
- 在中央 3D 视口区域集成文件选择与拖拽上传能力：
  - 未加载模型且未拖拽时，视口中央展示简洁的点击上传引导，并在视口右上角工具栏提供「上传模型 / 更换模型」按钮。
  - 仅在检测到鼠标文件拖拽进入窗口时，于中央 3D 视口上层触发毛玻璃拖拽面板（三张错落倾斜的卡片图标组合 + 提示文案），支持首次添加与已有模型时松手替换。
  - 非 `.glb` 文件后缀校验提示与大文件（`> 200MB`）提示迁移至视口内浮层展示。

## Capabilities

### New Capabilities

### Modified Capabilities

- `compression-workbench`: 调整工作台上传入口位置与触发交互，从左侧配置栏迁移至中央 3D 视口，仅在检测到文件拖拽时展示毛玻璃拖拽面板，并提供视口工具栏点击上传/更换入口。
- `glb-3d-preview`: 扩展 3D 视口以承载空态点击上传引导、右上角上传/更换模型按钮以及拖拽触发的毛玻璃覆盖层与格式/大文件提示。

## Impact

- Affected code: `src/App.tsx`, `src/components/Dropzone.tsx`, `src/components/Viewport3D.tsx`, `src/style.css`
- No breaking changes to compression worker, presets, or Three.js integration guide.
