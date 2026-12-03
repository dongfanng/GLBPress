import { describe, expect, it } from 'vitest';
import { THREEJS_GUIDE_FILENAME, THREEJS_GUIDE_MARKDOWN } from '../../src/lib/threejsGuide';

describe('threejsGuide', () => {
  it('uses a markdown filename for downloads', () => {
    expect(THREEJS_GUIDE_FILENAME).toMatch(/\.md$/);
    expect(THREEJS_GUIDE_FILENAME).toBe('glbpress-threejs-guide.md');
  });

  it('includes a zero-dependency GLB extension inspection snippet', () => {
    expect(THREEJS_GUIDE_MARKDOWN).toContain('extensionsUsed');
    expect(THREEJS_GUIDE_MARKDOWN).toContain('extensionsRequired');
    expect(THREEJS_GUIDE_MARKDOWN).toContain("readUInt32LE(12)");
  });

  it('covers all GLBPress output extensions and Three.js loaders', () => {
    const requiredTokens = [
      'KHR_draco_mesh_compression',
      'EXT_meshopt_compression',
      'KHR_texture_basisu',
      'KHR_mesh_quantization',
      'EXT_texture_webp',
      'DRACOLoader',
      'MeshoptDecoder',
      'KTX2Loader',
      'detectSupport(renderer)',
    ];
    for (const token of requiredTokens) {
      expect(THREEJS_GUIDE_MARKDOWN).toContain(token);
    }
  });

  it('instructs copying decoder assets from local node_modules/three', () => {
    expect(THREEJS_GUIDE_MARKDOWN).toContain('node_modules/three/examples/jsm/libs/draco/gltf/');
    expect(THREEJS_GUIDE_MARKDOWN).toContain('node_modules/three/examples/jsm/libs/basis/');
    expect(THREEJS_GUIDE_MARKDOWN).toContain('three/examples/jsm/libs/meshopt_decoder.module.js');
  });
});
