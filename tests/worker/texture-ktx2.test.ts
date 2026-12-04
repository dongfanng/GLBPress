import { Document } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeKTX2 } from '../../src/worker/texture-ktx2';

afterEach(() => vi.unstubAllGlobals());

describe('KTX2 encoder', () => {
  it('skips existing KTX2 and removes unused WebP extension', async () => {
    const doc = new Document();
    const texture = doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/ktx2');
    doc.createExtension(EXTTextureWebP);
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    const progress = vi.fn();
    await encodeKTX2(doc, 'etc1s', null, 128, progress);
    expect(decode).not.toHaveBeenCalled();
    expect(texture.getImage()).toEqual(new Uint8Array([1]));
    expect(progress).toHaveBeenCalledWith(1, 1);
    expect(doc.getRoot().listExtensionsUsed().map(ext => ext.extensionName)).toEqual(['KHR_texture_basisu']);
  });
  it('marks only color textures as sRGB', async () => {
    vi.stubGlobal('self', { location: { href: 'http://localhost/' } });
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 1, height: 1, close() {} }));
    vi.stubGlobal('OffscreenCanvas', class {
      getContext() { return { drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }; }
    });
    const spy = vi.fn().mockResolvedValue(new Uint8Array([1]));
    vi.doMock('ktx2-encoder', () => ({ encodeToKTX2: spy }));
    const doc = new Document();
    const textures = Array.from({ length: 5 }, () => doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/png'));
    doc.createMaterial().setBaseColorTexture(textures[0]).setEmissiveTexture(textures[1])
      .setMetallicRoughnessTexture(textures[2]).setOcclusionTexture(textures[3]).setNormalTexture(textures[4]);
    await encodeKTX2(doc, 'etc1s', null, 128);
    for (let i = 0; i < textures.length; i++) {
      expect(spy.mock.calls[i][1]).toMatchObject({ isPerceptual: i < 2, isSetKTX2SRGBTransferFunc: i < 2 });
    }
    vi.doUnmock('ktx2-encoder');
  });
  for (const isolated of [false, true]) {
    it(`encodes with cross-origin isolation ${isolated}`, async () => {
      vi.stubGlobal('self', {
        location: { href: 'http://localhost/' },
        crossOriginIsolated: isolated,
      });

      const close = vi.fn();
      vi.stubGlobal(
        'createImageBitmap',
        vi.fn().mockResolvedValue({ width: 8, height: 8, close }),
      );
      vi.stubGlobal(
        'OffscreenCanvas',
        class {
          getContext() {
            return {
              drawImage() {},
              getImageData() {
                return { data: new Uint8ClampedArray(8 * 8 * 4).fill(128) };
              },
            };
          }
        },
      );

      const doc = new Document();
      const texture = doc.createTexture().setImage(new Uint8Array([1])).setMimeType('image/png');
      if (isolated) {
        doc.createMaterial().setNormalTexture(texture);
      }

      const progress = vi.fn();
      await encodeKTX2(doc, 'etc1s', 1024, 180, progress);

      expect(Array.from(texture.getImage()!.slice(0, 12))).toEqual([
        171, 75, 84, 88, 32, 50, 48, 187, 13, 10, 26, 10,
      ]);
      expect(texture.getMimeType()).toBe('image/ktx2');
      expect(
        doc
          .getRoot()
          .listExtensionsUsed()
          .map(ext => ext.extensionName),
      ).toContain('KHR_texture_basisu');
      expect(close).toHaveBeenCalledOnce();
      expect(progress).toHaveBeenCalledWith(1, 1);
    });
  }
});
