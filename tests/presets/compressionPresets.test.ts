import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRESET_ID,
  compressionPresets,
  exportFilename,
  isCustomConfig,
  matchPreset,
  presetTemplates,
} from '../../src/presets/compressionPresets';

describe('compression preset templates', () => {
  it('defines the 4 scenario templates with explicit algorithm combinations', () => {
    expect(DEFAULT_PRESET_ID).toBe('web-standard');
    expect(presetTemplates.map(t => t.id)).toEqual([
      'web-standard',
      'fast-decode',
      'gpu-ktx2',
      'ultra-compact',
    ]);
    expect(compressionPresets['web-standard']).toMatchObject({
      geometry: 'draco',
      textureFormat: 'webp',
      quality: 80,
      maxTextureSize: 2048,
      simplify: false,
    });
    expect(compressionPresets['fast-decode']).toMatchObject({
      geometry: 'meshopt',
      textureFormat: 'webp',
      maxTextureSize: null,
      quality: 90,
      simplify: false,
    });
    expect(compressionPresets['gpu-ktx2']).toMatchObject({
      geometry: 'meshopt',
      textureFormat: 'etc1s',
      maxTextureSize: 2048,
      quality: 180,
      simplify: false,
    });
    expect(compressionPresets['ultra-compact']).toMatchObject({
      geometry: 'draco',
      simplify: true,
      ratio: 0.6,
      textureFormat: 'etc1s',
      maxTextureSize: 1024,
      quality: 180,
    });
  });

  it('matches active templates based on effective parameters only', () => {
    expect(matchPreset({ ...compressionPresets['web-standard'] })).toBe('web-standard');
    expect(isCustomConfig({ ...compressionPresets['web-standard'] })).toBe(false);

    // Changing an effective parameter enters custom mode
    expect(matchPreset({ ...compressionPresets['web-standard'], quality: 42 })).toBeNull();
    expect(isCustomConfig({ ...compressionPresets['web-standard'], quality: 42 })).toBe(true);
    expect(matchPreset({ ...compressionPresets['web-standard'], positionBits: 12 })).toBeNull();

    // Irrelevant parameters (ratio when simplify=false, quantize bits for meshopt) do not break matching
    expect(matchPreset({ ...compressionPresets['fast-decode'], ratio: 0.5, positionBits: 10 })).toBe('fast-decode');
  });

  it('formats export filenames for templates and custom configs', () => {
    expect(exportFilename('model.GLB', 'web-standard')).toBe('model_web-standard.glb');
    expect(exportFilename('model.glb', 'gpu-ktx2')).toBe('model_gpu-ktx2.glb');
    expect(exportFilename('model.glb', null)).toBe('model_custom.glb');
  });
});
