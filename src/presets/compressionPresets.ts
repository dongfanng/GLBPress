import type { CompressionConfig, PresetId } from '../types/compression';

export interface PresetTemplate {
  id: PresetId;
  name: string;
  summary: string;
  description: string;
  config: CompressionConfig;
}

export const DEFAULT_PRESET_ID: PresetId = 'web-standard';

export const presetTemplates: PresetTemplate[] = [
  {
    id: 'web-standard',
    name: 'Web 通用',
    summary: 'Draco · WebP',
    description: '适合常规 Web 展示，兼顾下载体积与接入成本',
    config: {
      geometry: 'draco',
      simplify: false,
      ratio: 1,
      error: 0.01,
      textureFormat: 'webp',
      maxTextureSize: 2048,
      quality: 80,
      positionBits: 14,
      normalBits: 10,
      texcoordBits: 12,
    },
  },
  {
    id: 'fast-decode',
    name: '动画保真',
    summary: 'Meshopt · WebP',
    description: '解码更快并保留原贴图尺寸，适合带骨骼/形变动画模型',
    config: {
      geometry: 'meshopt',
      simplify: false,
      ratio: 1,
      error: 0.01,
      textureFormat: 'webp',
      maxTextureSize: null,
      quality: 90,
      positionBits: 14,
      normalBits: 10,
      texcoordBits: 12,
    },
  },
  {
    id: 'gpu-ktx2',
    name: '显存优化',
    summary: 'Meshopt · KTX2',
    description: '纹理直出 GPU 压缩，适合多模型场景与移动端防爆显存',
    config: {
      geometry: 'meshopt',
      simplify: false,
      ratio: 1,
      error: 0.01,
      textureFormat: 'etc1s',
      maxTextureSize: 2048,
      quality: 180,
      positionBits: 14,
      normalBits: 10,
      texcoordBits: 12,
    },
  },
  {
    id: 'ultra-compact',
    name: '极限瘦身',
    summary: 'Draco · KTX2 · 减面',
    description: '叠加网格减面、低量化与 ETC1S，追求最小文件体积',
    config: {
      geometry: 'draco',
      simplify: true,
      ratio: 0.6,
      error: 0.01,
      textureFormat: 'etc1s',
      maxTextureSize: 1024,
      quality: 180,
      positionBits: 12,
      normalBits: 8,
      texcoordBits: 10,
    },
  },
];

export const compressionPresets: Record<PresetId, CompressionConfig> = Object.fromEntries(
  presetTemplates.map(template => [template.id, template.config]),
) as Record<PresetId, CompressionConfig>;

function matchesConfig(target: CompressionConfig, current: CompressionConfig): boolean {
  if (target.geometry !== current.geometry) return false;
  if (target.simplify !== current.simplify) return false;
  if (current.simplify && (target.ratio !== current.ratio || target.error !== current.error)) return false;
  if (target.textureFormat !== current.textureFormat) return false;
  if (current.textureFormat !== 'keep') {
    if (target.maxTextureSize !== current.maxTextureSize || target.quality !== current.quality) return false;
  }
  if (current.geometry === 'draco' || current.geometry === 'quantize') {
    if (
      target.positionBits !== current.positionBits ||
      target.normalBits !== current.normalBits ||
      target.texcoordBits !== current.texcoordBits
    ) {
      return false;
    }
  }
  return true;
}

export function matchPreset(config: CompressionConfig): PresetId | null {
  const matched = presetTemplates.find(template => matchesConfig(template.config, config));
  return matched ? matched.id : null;
}

export function isCustomConfig(config: CompressionConfig): boolean {
  return matchPreset(config) === null;
}

export function exportFilename(filename: string, id: PresetId | null): string {
  const suffix = id ?? 'custom';
  return `${filename.replace(/\.glb$/i, '')}_${suffix}.glb`;
}
