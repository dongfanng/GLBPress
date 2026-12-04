import type { Document } from '@gltf-transform/core';
import { dedup, draco, meshopt, prune, quantize, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import type { CompressionConfig } from '../types/compression';

export async function cleanGeometry(document: Document, config: CompressionConfig): Promise<void> {
  await document.transform(prune(), dedup());
  if (config.simplify && config.ratio < 1) {
    await MeshoptSimplifier.ready;
    await document.transform(
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: config.ratio, error: config.error }),
    );
  }
}
export async function compressGeometry(document: Document, config: CompressionConfig): Promise<void> {
  for (const extension of document.getRoot().listExtensionsUsed()) {
    if (['KHR_draco_mesh_compression', 'EXT_meshopt_compression'].includes(extension.extensionName)) {
      extension.dispose();
    }
  }
  const bits = {
    quantizePosition: config.positionBits,
    quantizeNormal: config.normalBits,
    quantizeTexcoord: config.texcoordBits,
  };
  switch (config.geometry) {
    case 'draco':
      await document.transform(draco(bits));
      break;
    case 'meshopt':
      await MeshoptEncoder.ready;
      await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
      break;
    case 'quantize':
      await document.transform(quantize(bits));
      break;
    case 'none':
      break;
  }
}
