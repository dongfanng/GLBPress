import { Document } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { getStats } from '../../src/worker/stats';

describe('model statistics', () => {
  for (const [mode, triangles] of [[4, 2], [5, 4], [6, 4]] as const) {
    it(`counts unindexed primitive mode ${mode}`, () => {
      const doc = new Document();
      const positions = doc.createAccessor().setType('VEC3').setArray(new Float32Array(18));
      doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION', positions).setMode(mode));
      expect(getStats(doc, 10)).toMatchObject({ bytes: 10, vertices: 6, triangles });
    });
  }
});
