import { Document } from '@gltf-transform/core';
import { KHRTextureBasisu } from '@gltf-transform/extensions';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeWebP, scaledSize } from '../../src/worker/texture-webp';

afterEach(() => vi.unstubAllGlobals());

describe('WebP textures', () => {
  it('re-encodes existing WebP at the requested quality', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4, height: 4, close() {} }));
    const convert = vi.fn().mockResolvedValue(new Blob(['new'], { type: 'image/webp' }));
    vi.stubGlobal('OffscreenCanvas', class {
      getContext() { return { drawImage() {} }; }
      convertToBlob = convert;
    });
    const doc = new Document();
    const texture = doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/webp');
    await encodeWebP(doc, 1024, 35);
    expect(convert).toHaveBeenCalledWith({ type: 'image/webp', quality: 0.35 });
    expect(texture.getImage()).toEqual(new TextEncoder().encode('new'));
  });
  it('skips KTX2 and preserves its extension', async () => {
    const doc = new Document();
    doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/ktx2');
    doc.createExtension(KHRTextureBasisu);
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    const progress = vi.fn();
    await encodeWebP(doc, null, 80, progress);
    expect(decode).not.toHaveBeenCalled();
    expect(progress).toHaveBeenCalledWith(1, 1);
    expect(doc.getRoot().listExtensionsUsed().map(ext => ext.extensionName)).toContain('KHR_texture_basisu');
  });

  it('removes an unused Basis extension', async () => {
    const doc = new Document();
    doc.createExtension(KHRTextureBasisu);
    await encodeWebP(doc, null, 80);
    expect(doc.getRoot().listExtensionsUsed()).toHaveLength(0);
  });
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
