import { Download, Play, Square } from 'lucide-react';
import type { CompressionStage, ModelStats, ProgressMessage, ResultMessage } from '../types/compression';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

const stages: Record<CompressionStage, string> = {
  parse: '解析模型',
  clean: '清理与减面',
  texture: '处理纹理',
  geometry: '压缩几何',
  serialize: '生成 GLB',
};

export function statusLabel(running: boolean, error: string | null, result: boolean, stage?: CompressionStage): string {
  return running ? stages[stage ?? 'parse'] : error ? '压缩失败' : result ? '压缩完成' : '准备就绪';
}

export function sizeChange(before: number, after: number): { text: string; increased: boolean } {
  if (!before) return { text: '—', increased: false };
  const change = (1 - after / before) * 100;
  return { text: `${change < 0 ? '增加' : '减少'} ${Math.abs(change).toFixed(1)}%`, increased: change < 0 };
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(3, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** index).toFixed(index ? 2 : 0)} ${units[index]}`;
}

interface MetricsPanelProps {
  file: File | null;
  stats: ModelStats | null;
  running: boolean;
  progress: ProgressMessage | null;
  result: ResultMessage | null;
  error: string | null;
  onStart: () => void;
  onCancel: () => void;
  onDownload: () => void;
}

export function MetricsPanel({
  file,
  stats,
  running,
  progress,
  result,
  error,
  onStart,
  onCancel,
  onDownload,
}: MetricsPanelProps) {
  const before = result?.before ?? stats;
  const after = result?.after;

  const statusText = statusLabel(running, error, !!result, progress?.stage);
  const change = after && file ? sizeChange(file.size, after.bytes) : null;

  const percentText = running ? `${Math.round(progress?.percent ?? 0)}%` : result ? '100%' : '';
  const progressValue = running ? (progress?.percent ?? 0) : result ? 100 : 0;

  const statusDetail =
    running && progress?.textureCount
      ? `纹理 ${progress.textureIndex} / ${progress.textureCount}`
      : error
        ? '压缩未完成，请检查下方错误信息后重试'
        : result
          ? `耗时 ${(result.elapsedMs / 1000).toFixed(1)} 秒`
          : '选择模型和压缩参数后开始';

  return (
    <aside className="metrics">
      <h2>压缩结果</h2>

      <div className="status-card">
        <div className="status-top">
          <span className={`status-dot ${running ? 'busy' : error ? 'failed' : ''}`} />
          <strong>
            <Badge>{statusText}</Badge>
          </strong>
          <span>{percentText}</span>
        </div>

        <Progress className="progress-track" value={progressValue} aria-label="压缩进度" />
        <small>{statusDetail}</small>
      </div>

      <div className="metrics-title">
        模型数据 <span>原始 / 压缩后</span>
      </div>

      <div className="metric-row">
        <span>文件体积</span>
        <strong>
          {file ? formatBytes(file.size) : '—'} <i>/</i> {after ? formatBytes(after.bytes) : '—'}
        </strong>
      </div>
      <div className={`metric-row metric-row-savings${change?.increased ? ' increase' : ''}`}>
        <span>体积变化</span>
        <strong>{change?.text ?? '—'}</strong>
      </div>
      <div className="metric-row">
        <span>网格</span>
        <strong>
          {before?.meshes.toLocaleString() ?? '—'} <i>/</i> {after?.meshes.toLocaleString() ?? '—'}
        </strong>
      </div>
      <div className="metric-row">
        <span>顶点</span>
        <strong>
          {before?.vertices.toLocaleString() ?? '—'} <i>/</i>{' '}
          {after?.vertices.toLocaleString() ?? '—'}
        </strong>
      </div>
      <div className="metric-row">
        <span>三角面</span>
        <strong>
          {before?.triangles.toLocaleString() ?? '—'} <i>/</i>{' '}
          {after?.triangles.toLocaleString() ?? '—'}
        </strong>
      </div>
      <div className="metric-row">
        <span>纹理</span>
        <strong>
          {before?.textures.toLocaleString() ?? '—'} <i>/</i>{' '}
          {after?.textures.toLocaleString() ?? '—'}
        </strong>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        {running ? (
          <Button variant="secondary" onClick={onCancel}>
            <Square size={14} />
            取消压缩
          </Button>
        ) : (
          <Button disabled={!file} onClick={onStart}>
            <Play size={14} />
            开始压缩
          </Button>
        )}
        <Button variant="secondary" disabled={!result || running} onClick={onDownload}>
          <Download size={14} />
          下载 GLB
        </Button>
      </div>
    </aside>
  );
}
