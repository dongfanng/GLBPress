import { describe, expect, it } from 'vitest';
import { Document, WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getStats } from '../../src/worker/stats';

describe('GLB IO and statistics', () => {
  it('round-trips a triangle GLB and reports its geometry', async () => {
    const doc = new Document();
    const buffer = doc.createBuffer();
    const positions = doc.createAccessor().setType('VEC3').setArray(new Float32Array([0,0,0, 1,0,0, 0,1,0])).setBuffer(buffer);
    const primitive = doc.createPrimitive().setAttribute('POSITION', positions);
    const mesh = doc.createMesh().addPrimitive(primitive);
    doc.createScene().addChild(doc.createNode().setMesh(mesh));
    const io = new WebIO().registerExtensions(ALL_EXTENSIONS);
    const binary = await io.writeBinary(doc);
    const result = await io.readBinary(binary);
    expect(Array.from(binary.slice(0, 4))).toEqual([0x67, 0x6c, 0x54, 0x46]);
    expect(getStats(result, binary.byteLength)).toEqual({bytes: binary.byteLength, meshes: 1, vertices: 3, triangles: 1, textures: 0});
  });
});
