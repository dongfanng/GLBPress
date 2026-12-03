import type { CompressionConfig, PresetId } from '../types/compression';
export const compressionPresets: Record<PresetId, CompressionConfig> = {
  'high-fidelity': { geometry: 'meshopt', simplify: false, ratio: 1, error: 0.01, textureFormat: 'webp', maxTextureSize: null, quality: 90, positionBits: 14, normalBits: 10, texcoordBits: 12 },
  balanced: { geometry: 'draco', simplify: false, ratio: 1, error: 0.01, textureFormat: 'webp', maxTextureSize: 2048, quality: 80, positionBits: 14, normalBits: 10, texcoordBits: 12 },
  'ultra-compact': { geometry: 'draco', simplify: true, ratio: 0.6, error: 0.01, textureFormat: 'etc1s', maxTextureSize: 1024, quality: 180, positionBits: 12, normalBits: 8, texcoordBits: 10 },
};
export function isCustomConfig(id: PresetId, config: CompressionConfig): boolean {
  const preset = compressionPresets[id];
  return (Object.keys(preset) as (keyof CompressionConfig)[]).some(key => preset[key] !== config[key]);
}
export function exportFilename(filename: string, id: PresetId): string {
  return `${filename.replace(/\.glb$/i, '')}_${id}.glb`;
}
