import { Document } from '@gltf-transform/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeWebP, scaledSize } from '../../src/worker/texture-webp';

afterEach(() => vi.unstubAllGlobals());

describe('WebP textures', () => {
  it('scales proportionally without enlarging', () => {
    expect(scaledSize(4096, 2048, 2048)).toEqual([2048, 1024]);
    expect(scaledSize(10, 20, null)).toEqual([10, 20]);
  });

  it('releases bitmap and rejects a browser fallback MIME type', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4, height: 4, close }));
    vi.stubGlobal(
      'OffscreenCanvas',
      class {
        getContext() {
          return { drawImage() {} };
        }
        async convertToBlob() {
          return new Blob(['png'], { type: 'image/png' });
        }
      },
    );

    const doc = new Document();
    doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/png');

    await expect(encodeWebP(doc, 2, 80)).rejects.toThrow('WebP');
    expect(close).toHaveBeenCalledOnce();
    expect(doc.getRoot().listTextures()[0].getMimeType()).toBe('image/png');
  });

  it('stores WebP and registers its extension', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4, height: 2, close }));
    vi.stubGlobal(
      'OffscreenCanvas',
      class {
        getContext() {
          return { drawImage() {} };
        }
        async convertToBlob() {
          return new Blob(['webp'], { type: 'image/webp' });
        }
      },
    );

    const doc = new Document();
    doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/png');

    const progress = vi.fn();
    await encodeWebP(doc, 2, 80, progress);

    expect(doc.getRoot().listTextures()[0].getMimeType()).toBe('image/webp');
    expect(
      doc
        .getRoot()
        .listExtensionsUsed()
        .map(ext => ext.extensionName),
    ).toContain('EXT_texture_webp');
    expect(close).toHaveBeenCalledOnce();
    expect(progress).toHaveBeenCalledWith(1, 1);
  });
});
