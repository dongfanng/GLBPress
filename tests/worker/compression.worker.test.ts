import { Document } from '@gltf-transform/core';
import { describe, expect, it, vi } from 'vitest';
import { compressionPresets } from '../../src/presets/compressionPresets';

const doc = new Document();

vi.mock('../../src/worker/io', () => ({
  createIO: async () => ({
    readBinary: async () => doc,
    writeBinary: async () => new Uint8Array([1, 2, 3]),
  }),
}));

vi.mock('../../src/worker/geometry', () => ({
  cleanGeometry: async () => {},
  compressGeometry: async () => {},
}));

vi.mock('../../src/worker/texture-webp', () => ({
  encodeWebP: async (
    _doc: unknown,
    _limit: unknown,
    _quality: unknown,
    progress: (index: number, total: number) => void,
  ) => progress(1, 1),
}));

vi.mock('../../src/worker/texture-ktx2', () => ({
  encodeKTX2: vi.fn(),
}));

describe('worker protocol', () => {
  it('reports ordered stages and transfers its result', async () => {
    const postMessage = vi.fn();
    const worker = {
      postMessage,
      onmessage: null as null | ((event: unknown) => Promise<void>),
    };

    vi.stubGlobal('self', worker);
    await import('../../src/worker/compression.worker');
    await worker.onmessage!({
      data: {
        type: 'compress',
        id: 7,
        buffer: new ArrayBuffer(5),
        config: compressionPresets['web-standard'],
      },
    });

    const messages = postMessage.mock.calls.map(call => call[0]);
    expect(messages.filter(m => m.type === 'progress').map(m => m.stage)).toEqual([
      'parse',
      'clean',
      'texture',
      'texture',
      'geometry',
      'serialize',
      'serialize',
    ]);
    expect(messages.at(-1)).toMatchObject({
      type: 'result',
      id: 7,
      before: { bytes: 5 },
      after: { bytes: 3 },
    });
    expect(postMessage.mock.calls.at(-1)![1]).toEqual([messages.at(-1).buffer]);
    vi.unstubAllGlobals();
  });
});
