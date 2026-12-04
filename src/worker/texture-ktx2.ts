import type { Document } from '@gltf-transform/core';
import { KHRTextureBasisu } from '@gltf-transform/extensions';
import { scaledSize } from './texture-webp';

export async function encodeKTX2(
  document: Document,
  format: 'etc1s' | 'uastc',
  limit: number | null,
  quality: number,
  progress: (index: number, total: number) => void = () => {},
): Promise<void> {
  const textures = document.getRoot().listTextures();
  if (!textures.length) return;

  let encodeToKTX2: (typeof import('ktx2-encoder'))['encodeToKTX2'] | null = null;
  const normalTextures = new Set(
    document
      .getRoot()
      .listMaterials()
      .map(material => material.getNormalTexture())
      .filter(Boolean),
  );
  const srgbTextures = new Set(
    document.getRoot().listMaterials().flatMap(material => [
      material.getBaseColorTexture(),
      material.getEmissiveTexture(),
    ]).filter(Boolean),
  );

  for (let i = 0; i < textures.length; i++) {
    const texture = textures[i];
    const bytes = texture.getImage();
    if (!bytes || texture.getMimeType() === 'image/ktx2') {
      progress(i + 1, textures.length);
      continue;
    }

    const bitmap = await createImageBitmap(
      new Blob([new Uint8Array(bytes)], { type: texture.getMimeType() }),
    );
    let pixels: Uint8Array;
    let width: number;
    let height: number;

    try {
      [width, height] = scaledSize(bitmap.width, bitmap.height, limit);
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('无法创建纹理绘制上下文');
      }
      context.drawImage(bitmap, 0, 0, width, height);
      pixels = new Uint8Array(context.getImageData(0, 0, width, height).data);
    } finally {
      bitmap.close();
    }

    const normal = normalTextures.has(texture);
    const uastc = normal || format === 'uastc';
    const wasmUrl = new URL(
      `${import.meta.env.BASE_URL}wasm/basis/basis_encoder.wasm`,
      self.location.href,
    ).href;

    if (!encodeToKTX2) {
      ({ encodeToKTX2 } = await import('ktx2-encoder'));
    }

    const output = await encodeToKTX2(pixels, {
      wasmUrl,
      isUASTC: uastc,
      isNormalMap: normal,
      isPerceptual: srgbTextures.has(texture) && !normal,
      isSetKTX2SRGBTransferFunc: srgbTextures.has(texture) && !normal,
      qualityLevel: Math.max(1, Math.min(255, Math.round(quality))),
      isKTX2File: true,
      needSupercompression: uastc,
      enableRDO: uastc,
      generateMipmap: true,
      imageDecoder: async () => ({ data: pixels, width, height }),
    });

    texture.setImage(output).setMimeType('image/ktx2');
    progress(i + 1, textures.length);
  }

  if (textures.some(texture => texture.getMimeType() === 'image/ktx2')) {
    document.createExtension(KHRTextureBasisu).setRequired(true);
  }
  if (!textures.some(texture => texture.getMimeType() === 'image/webp')) {
    document.getRoot().listExtensionsUsed().find(ext => ext.extensionName === 'EXT_texture_webp')?.dispose();
  }
}
