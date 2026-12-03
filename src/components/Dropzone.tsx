import { Box, Layers, Sparkles } from 'lucide-react';

interface DropzoneProps {
  hasFile: boolean;
}

export function Dropzone({ hasFile }: DropzoneProps) {
  const title = hasFile ? 'GLB 模型拖动到此处即可替换' : 'GLB 模型拖动到此处即可添加';
  const subtitle = '仅支持 .glb 格式 · 本地浏览器离线处理';

  return (
    <div className="viewport-dropzone dragging" aria-live="polite">
      <div className="dropzone-hero">
        <div className="dropzone-cards" aria-hidden="true">
          <span className="dropzone-glow" />
          <span className="dropzone-card card-left">
            <Layers size={22} strokeWidth={2.2} />
          </span>
          <span className="dropzone-card card-right">
            <Sparkles size={22} strokeWidth={2.2} />
          </span>
          <span className="dropzone-card card-front">
            <Box size={26} strokeWidth={2.2} />
          </span>
        </div>
        <strong className="dropzone-title">{title}</strong>
        <p className="dropzone-subtitle">{subtitle}</p>
      </div>
    </div>
  );
}
