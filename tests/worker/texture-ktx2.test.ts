import { Document } from '@gltf-transform/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeKTX2 } from '../../src/worker/texture-ktx2';

afterEach(() => vi.unstubAllGlobals());

describe('KTX2 encoder', () => {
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
