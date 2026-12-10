import { useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { CompressionConfig, TextureFormat } from '../types/compression';
import { compressionPresets, matchPreset, presetTemplates } from '../presets/compressionPresets';
import { Badge } from './ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';

function isKtx2Format(format: TextureFormat): boolean {
  return format === 'etc1s' || format === 'uastc';
}

export function clampSimplificationError(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0;
}

export function ControlPanel({
  config,
  onChange,
}: {
  config: CompressionConfig;
  onChange: (config: CompressionConfig) => void;
}) {
  const [quantizeOpen, setQuantizeOpen] = useState(false);
  const activePreset = matchPreset(config);
  const set = <K extends keyof CompressionConfig>(key: K, value: CompressionConfig[K]) =>
    onChange({ ...config, [key]: value });

  const handleTextureFormatChange = (nextFormat: TextureFormat) => {
    let nextQuality = config.quality;
    const prevIsKtx2 = isKtx2Format(config.textureFormat);
    const nextIsKtx2 = isKtx2Format(nextFormat);
    if (!prevIsKtx2 && nextIsKtx2) {
      nextQuality = Math.max(1, Math.min(255, Math.round((config.quality / 100) * 255)));
    } else if (prevIsKtx2 && nextFormat === 'webp') {
      nextQuality = Math.max(1, Math.min(100, Math.round((config.quality / 255) * 100)));
    }
    onChange({ ...config, textureFormat: nextFormat, quality: nextQuality });
  };

  const showQuantize = config.geometry === 'draco' || config.geometry === 'quantize';
  const qualityMax = isKtx2Format(config.textureFormat) ? 255 : 100;

  return (
    <div className="control-panel">
      <div className="section-heading">
        <h2>压缩设置</h2>
        {activePreset === null ? <Badge>自定义</Badge> : <SlidersHorizontal size={15} aria-hidden="true" />}
      </div>

      <div className="config-group">
        <div className="group-label">快捷方案</div>
        <div className="template-grid">
          {presetTemplates.map(item => (
            <button
              key={item.id}
              type="button"
              className={`template-chip${activePreset === item.id ? ' active' : ''}`}
              title={item.description}
              aria-pressed={activePreset === item.id}
              onClick={() => onChange({ ...item.config })}
            >
              <strong>{item.name}</strong>
              <small>{item.summary}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="config-group config-section">
        <div className="group-label">几何压缩</div>
        <div className="config-fields">
          <label>
            几何算法
            <Select
              value={config.geometry}
              onValueChange={value => set('geometry', value as CompressionConfig['geometry'])}
            >
              <SelectTrigger aria-label="几何算法">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draco">Draco</SelectItem>
                <SelectItem value="meshopt">Meshopt</SelectItem>
                <SelectItem value="quantize">Quantize</SelectItem>
                <SelectItem value="none">保持原样</SelectItem>
              </SelectContent>
            </Select>
          </label>

          <label className="check">
            <Switch checked={config.simplify} onCheckedChange={value => set('simplify', value)} />
            启用网格减面
          </label>

          {config.simplify && (
            <>
              <label>
                <span className="field-row">
                  <span>保留比例</span>
                  <b>{Math.round(config.ratio * 100)}%</b>
                </span>
                <Slider
                  aria-label="保留比例"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={[config.ratio]}
                  onValueChange={([value]) => set('ratio', value)}
                />
              </label>
              <label>
                误差阈值
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.001"
                  value={config.error}
                  onChange={e => set('error', clampSimplificationError(e.target.value))}
                />
              </label>
            </>
          )}

          {showQuantize && (
            <Collapsible open={quantizeOpen} onOpenChange={setQuantizeOpen} className="sub-collapsible">
              <span className="sub-label" id="quantize-label">量化精度</span>
              <CollapsibleTrigger className="sub-trigger" aria-labelledby="quantize-label">
                <span className="sub-trigger-meta">
                  <span>{config.positionBits}/{config.normalBits}/{config.texcoordBits} bit</span>
                  <ChevronDown size={14} className={quantizeOpen ? 'expanded' : ''} />
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="sub-fields">
                <label>
                  <span className="field-row">
                    <span>位置量化</span>
                    <b>{config.positionBits} bit</b>
                  </span>
                  <Slider
                    aria-label="位置量化"
                    min={8}
                    max={16}
                    step={1}
                    value={[config.positionBits]}
                    onValueChange={([value]) => set('positionBits', value)}
                  />
                </label>
                <label>
                  <span className="field-row">
                    <span>法线量化</span>
                    <b>{config.normalBits} bit</b>
                  </span>
                  <Slider
                    aria-label="法线量化"
                    min={6}
                    max={12}
                    step={1}
                    value={[config.normalBits]}
                    onValueChange={([value]) => set('normalBits', value)}
                  />
                </label>
                <label>
                  <span className="field-row">
                    <span>UV 量化</span>
                    <b>{config.texcoordBits} bit</b>
                  </span>
                  <Slider
                    aria-label="UV 量化"
                    min={8}
                    max={14}
                    step={1}
                    value={[config.texcoordBits]}
                    onValueChange={([value]) => set('texcoordBits', value)}
                  />
                </label>
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </div>

      <div className="config-group config-section">
        <div className="group-label">纹理压缩</div>
        <div className="config-fields">
          <label>
            纹理格式
            <Select
              value={config.textureFormat}
              onValueChange={value => handleTextureFormatChange(value as TextureFormat)}
            >
              <SelectTrigger aria-label="纹理格式">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="keep">保持原样</SelectItem>
                <SelectItem value="webp">WebP</SelectItem>
                <SelectItem value="etc1s">KTX2 · ETC1S</SelectItem>
                <SelectItem value="uastc">KTX2 · UASTC</SelectItem>
              </SelectContent>
            </Select>
          </label>

          {config.textureFormat !== 'keep' && (
            <>
              <label>
                最大纹理尺寸
                <Select
                  value={String(config.maxTextureSize ?? 'original')}
                  onValueChange={value =>
                    set('maxTextureSize', value === 'original' ? null : Number(value))
                  }
                >
                  <SelectTrigger aria-label="最大纹理尺寸">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="original">原尺寸</SelectItem>
                    <SelectItem value="4096">4096</SelectItem>
                    <SelectItem value="2048">2048</SelectItem>
                    <SelectItem value="1024">1024</SelectItem>
                  </SelectContent>
                </Select>
              </label>

              <label>
                <span className="field-row">
                  <span>纹理质量</span>
                  <b>
                    {config.quality} / {qualityMax}
                  </b>
                </span>
                <Slider
                  aria-label="纹理质量"
                  min={1}
                  max={qualityMax}
                  value={[config.quality]}
                  onValueChange={([value]) => set('quality', value)}
                />
              </label>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export { compressionPresets };
