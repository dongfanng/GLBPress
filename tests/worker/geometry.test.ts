import { Document } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { compressionPresets } from '../../src/presets/compressionPresets';
import { cleanGeometry, compressGeometry } from '../../src/worker/geometry';

function createGridDocument(): Document {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const positions: number[] = [];
  const indices: number[] = [];

  for (let y = 0; y <= 10; y++) {
    for (let x = 0; x <= 10; x++) {
      positions.push(x, y, 0);
    }
  }

  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const a = y * 11 + x;
      indices.push(a, a + 1, a + 11, a + 1, a + 12, a + 11);
    }
  }

  const position = doc
    .createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(positions))
    .setBuffer(buffer);
  const index = doc
    .createAccessor()
    .setType('SCALAR')
    .setArray(new Uint16Array(indices))
    .setBuffer(buffer);
  const mesh = doc
    .createMesh()
    .addPrimitive(doc.createPrimitive().setAttribute('POSITION', position).setIndices(index));

  doc.createScene().addChild(doc.createNode().setMesh(mesh));
  return doc;
}

describe('geometry transforms', () => {
  for (const [from, to] of [['draco', 'none'], ['meshopt', 'none'], ['draco', 'meshopt'], ['meshopt', 'draco']] as const) {
    it(`switches from ${from} to ${to}`, async () => {
      const doc = createGridDocument();
      await compressGeometry(doc, { ...compressionPresets['web-standard'], geometry: from });
      await compressGeometry(doc, { ...compressionPresets['web-standard'], geometry: to });
      const names = doc.getRoot().listExtensionsUsed().map(ext => ext.extensionName);
      expect(names).not.toContain(from === 'draco' ? 'KHR_draco_mesh_compression' : 'EXT_meshopt_compression');
      if (to !== 'none') expect(names).toContain(to === 'draco' ? 'KHR_draco_mesh_compression' : 'EXT_meshopt_compression');
    });
  }
  const modes = [
    ['draco', 'KHR_draco_mesh_compression'],
    ['meshopt', 'EXT_meshopt_compression'],
    ['quantize', 'KHR_mesh_quantization'],
    ['none', null],
  ] as const;

  for (const [mode, extension] of modes) {
    it(`handles ${mode}`, async () => {
      const doc = createGridDocument();
      const config = { ...compressionPresets['web-standard'], geometry: mode };
      await cleanGeometry(doc, config);
      await compressGeometry(doc, config);

      const names = doc
        .getRoot()
        .listExtensionsUsed()
        .map(ext => ext.extensionName);

      if (extension) {
        expect(names).toContain(extension);
      } else {
        expect(names).toEqual([]);
      }
      expect(doc.getRoot().listMeshes()).toHaveLength(1);
    });
  }

  it('reduces a grid in place when simplification is enabled', async () => {
    const doc = createGridDocument();
    await cleanGeometry(doc, {
      ...compressionPresets['web-standard'],
      simplify: true,
      ratio: 0.6,
      error: 0.01,
    });

    const indexCount = doc.getRoot().listMeshes()[0].listPrimitives()[0].getIndices()!.getCount();
    expect(indexCount).toBeLessThan(600);
  });
});
