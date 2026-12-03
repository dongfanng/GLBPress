import { describe, expect, it } from 'vitest';
import { compressionPresets, exportFilename, isCustomConfig } from '../../src/presets/compressionPresets';
describe('compression presets', () => {
  it('defines the specified defaults', () => {
    expect(compressionPresets.balanced).toMatchObject({ geometry: 'draco', textureFormat: 'webp', quality: 80, maxTextureSize: 2048, simplify: false });
    expect(compressionPresets['high-fidelity']).toMatchObject({ geometry: 'meshopt', maxTextureSize: null, quality: 90 });
    expect(compressionPresets['ultra-compact']).toMatchObject({ ratio: 0.6, textureFormat: 'etc1s', quality: 180 });
  });
  it('detects overrides and formats names', () => {
    expect(isCustomConfig('balanced', { ...compressionPresets.balanced })).toBe(false);
    expect(isCustomConfig('balanced', { ...compressionPresets.balanced, quality: 42 })).toBe(true);
    expect(exportFilename('model.GLB', 'balanced')).toBe('model_balanced.glb');
  });
});
