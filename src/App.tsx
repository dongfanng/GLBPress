import { Box, Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ControlPanel, compressionPresets } from './components/ControlPanel';
import { MetricsPanel, formatBytes } from './components/MetricsPanel';
import { Button } from './components/ui/button';
import { Viewport3D } from './components/Viewport3D';
import { useCompressor } from './hooks/useCompressor';
import { copyThreejsGuide, downloadThreejsGuide } from './lib/threejsGuide';
import { DEFAULT_PRESET_ID, exportFilename, matchPreset } from './presets/compressionPresets';
import type { CompressionConfig, ModelStats, PresetId } from './types/compression';

type CopyState = 'idle' | 'copied' | 'failed';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [config, setConfig] = useState<CompressionConfig>({
    ...compressionPresets[DEFAULT_PRESET_ID],
  });
  const [stats, setStats] = useState<ModelStats | null>(null);
  const [resultPreset, setResultPreset] = useState<PresetId | null>(DEFAULT_PRESET_ID);
  const [copyState, setCopyState] = useState<CopyState>('idle');

  const copyTimerRef = useRef<number | null>(null);
  const compressor = useCompressor();

  const compressed = useMemo(
    () =>
      compressor.result
        ? new Blob([compressor.result.buffer], { type: 'model/gltf-binary' })
        : null,
    [compressor.result],
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleSelectFile = (nextFile: File) => {
    compressor.reset();
    setFile(nextFile);
    setStats(null);
  };

  const handleStats = (nextStats: Omit<ModelStats, 'bytes'>) => {
    setStats(file ? { ...nextStats, bytes: file.size } : null);
  };

  const handleStartCompression = () => {
    if (!file) return;
    setResultPreset(matchPreset(config));
    void compressor.start(file, config);
  };

  const handleDownload = () => {
    if (!compressed || !file) return;
    const url = URL.createObjectURL(compressed);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFilename(file.name, resultPreset);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyGuide = async () => {
    const ok = await copyThreejsGuide();
    setCopyState(ok ? 'copied' : 'failed');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
  };

  const copyLabel =
    copyState === 'copied'
      ? '已复制 Three.js 加载指南'
      : copyState === 'failed'
        ? '复制失败'
        : '复制 Three.js 加载指南 Markdown';

  const copyText =
    copyState === 'copied'
      ? '已复制'
      : copyState === 'failed'
        ? '复制失败'
        : 'Three.js 加载指南';

  const copyButtonClass = [
    'header-guide-copy',
    copyState === 'copied' ? 'copied' : '',
    copyState === 'failed' ? 'failed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Box size={19} />
          </span>
          <strong>
            GLB<span>Press</span>
          </strong>
        </div>

        {file && (
          <div className="header-file" title={file.name}>
            {file.name} · {formatBytes(file.size)}
          </div>
        )}

        <div className="header-right">
          <div className="header-note">
            <span /> 本地处理
          </div>

          <div className="header-guide" role="group" aria-label="Three.js 加载指南">
            <Button
              type="button"
              variant="ghost"
              className={copyButtonClass}
              onClick={handleCopyGuide}
              title={copyLabel}
              aria-label={copyLabel}
            >
              <span>{copyText}</span>
              {copyState === 'copied' ? (
                <Check size={13} />
              ) : copyState === 'failed' ? (
                <X size={13} />
              ) : (
                <Copy size={13} />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="header-guide-download"
              onClick={downloadThreejsGuide}
              title="下载 Three.js 加载指南 (.md)"
              aria-label="下载 Three.js 加载指南 Markdown"
            >
              <Download size={13} />
            </Button>
          </div>
        </div>
      </header>

      <main className="workspace">
        <aside className="left-panel">
          <ControlPanel config={config} onChange={setConfig} />
        </aside>

        <Viewport3D
          original={file}
          compressed={compressed}
          onFile={handleSelectFile}
          onStats={handleStats}
        />

        <MetricsPanel
          file={file}
          stats={stats}
          running={compressor.running}
          progress={compressor.progress}
          result={compressor.result}
          error={compressor.error}
          onStart={handleStartCompression}
          onCancel={compressor.cancel}
          onDownload={handleDownload}
        />
      </main>
    </div>
  );
}
