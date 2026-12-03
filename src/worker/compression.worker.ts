/// <reference lib="webworker" />
import type { CompressionRequest, CompressionStage, WorkerMessage } from '../types/compression';
import { cleanGeometry, compressGeometry } from './geometry';
import { createIO } from './io';
import { getStats } from './stats';
import { encodeKTX2 } from './texture-ktx2';
import { encodeWebP } from './texture-webp';

const worker = self as unknown as DedicatedWorkerGlobalScope;

worker.onmessage = async (event: MessageEvent<CompressionRequest>) => {
  const { id, buffer, config } = event.data;
  let stage: CompressionStage = 'parse';
  const started = performance.now();

  const progress = (percent: number, extra: Partial<WorkerMessage> = {}) => {
    worker.postMessage({ type: 'progress', id, stage, percent, ...extra });
  };

  try {
    progress(2);
    const io = await createIO();
    const doc = await io.readBinary(new Uint8Array(buffer));
    const before = getStats(doc, buffer.byteLength);

    stage = 'clean';
    progress(15);
    await cleanGeometry(doc, config);

    stage = 'texture';
    progress(30);
    const textureProgress = (index: number, count: number) => {
      progress(30 + Math.round((40 * index) / Math.max(1, count)), {
        textureIndex: index,
        textureCount: count,
      });
    };

    if (config.textureFormat === 'webp') {
      await encodeWebP(doc, config.maxTextureSize, config.quality, textureProgress);
    } else if (config.textureFormat === 'etc1s' || config.textureFormat === 'uastc') {
      await encodeKTX2(
        doc,
        config.textureFormat,
        config.maxTextureSize,
        config.quality,
        textureProgress,
      );
    }

    stage = 'geometry';
    progress(72);
    await compressGeometry(doc, config);

    stage = 'serialize';
    progress(88);
    const result = await io.writeBinary(doc);
    const after = getStats(doc, result.byteLength);
    const output = result.buffer.slice(
      result.byteOffset,
      result.byteOffset + result.byteLength,
    ) as ArrayBuffer;

    progress(100);
    worker.postMessage(
      {
        type: 'result',
        id,
        buffer: output,
        before,
        after,
        elapsedMs: performance.now() - started,
      },
      [output],
    );
  } catch (error) {
    worker.postMessage({
      type: 'error',
      id,
      stage,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
