import type { Document } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';

export function scaledSize(
  width: number,
  height: number,
  limit: number | null,
): [number, number] {
  const scale = limit ? Math.min(1, limit / Math.max(width, height)) : 1;
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

export async function encodeWebP(
  document: Document,
  limit: number | null,
  quality: number,
  progress: (index: number, total: number) => void = () => {},
): Promise<void> {
  const textures = document.getRoot().listTextures();

  for (let i = 0; i < textures.length; i++) {
    const texture = textures[i];
    const bytes = texture.getImage();
    if (!bytes) {
      progress(i + 1, textures.length);
      continue;
    }

    const size = texture.getMimeType() === 'image/webp' ? texture.getSize() : null;
    if (texture.getMimeType() === 'image/webp' && size && (!limit || Math.max(...size) <= limit)) {
      progress(i + 1, textures.length);
      continue;
    }

    const bitmap = await createImageBitmap(
      new Blob([new Uint8Array(bytes)], { type: texture.getMimeType() }),
    );
    let blob: Blob;

    try {
      const [width, height] = scaledSize(bitmap.width, bitmap.height, limit);
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('无法创建纹理绘制上下文');
      }
      context.drawImage(bitmap, 0, 0, width, height);
      blob = await canvas.convertToBlob({
        type: 'image/webp',
        quality: Math.max(0, Math.min(1, quality / 100)),
      });
    } finally {
      bitmap.close();
    }

    if (blob.type !== 'image/webp') {
      throw new Error('当前浏览器不支持 WebP 编码');
    }

    texture.setImage(new Uint8Array(await blob.arrayBuffer())).setMimeType('image/webp');
    progress(i + 1, textures.length);
  }

  if (textures.some(texture => texture.getMimeType() === 'image/webp')) {
    document.createExtension(EXTTextureWebP).setRequired(true);
  }
}
