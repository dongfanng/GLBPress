import type { Document } from '@gltf-transform/core';
import type { ModelStats } from '../types/compression';

export function getStats(document: Document, bytes: number): ModelStats {
  const root = document.getRoot();
  let vertices = 0;
  let triangles = 0;
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const count = primitive.getAttribute('POSITION')?.getCount() ?? 0;
      vertices += count;
      const elements = primitive.getIndices()?.getCount() ?? count;
      if (primitive.getMode() === 4) triangles += Math.floor(elements / 3);
      else if (primitive.getMode() === 5 || primitive.getMode() === 6) triangles += Math.max(0, elements - 2);
    }
  }
  return {
    bytes,
    meshes: root.listMeshes().length,
    vertices,
    triangles,
    textures: root.listTextures().length,
  };
}
