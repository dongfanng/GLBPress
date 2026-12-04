import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({ setters: [] as ReturnType<typeof vi.fn>[] }));
vi.mock('react', () => ({
  useState: (initial: unknown) => {
    const setter = vi.fn();
    harness.setters.push(setter);
    return [initial, setter];
  },
  useRef: (value: unknown) => ({ current: value }),
  useCallback: (fn: unknown) => fn,
  useEffect: () => {},
}));
import { useCompressor } from '../../src/hooks/useCompressor';
import { compressionPresets } from '../../src/presets/compressionPresets';

class MockWorker {
  static instance: MockWorker;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() { MockWorker.instance = this; }
}

describe('useCompressor progress', () => {
  beforeEach(() => { harness.setters = []; vi.stubGlobal('Worker', MockWorker); });
  afterEach(() => vi.unstubAllGlobals());
  const file = { arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) } as File;
  const config = compressionPresets['web-standard'];

  for (const type of ['result', 'error', 'worker-error'] as const) {
    it(`clears progress on ${type}`, async () => {
      const hook = useCompressor();
      await hook.start(file, config);
      const worker = MockWorker.instance;
      worker.onmessage!({ data: { type: 'progress', id: 1 } });
      if (type === 'worker-error') worker.onerror!({ message: 'failed' });
      else worker.onmessage!({ data: { type, id: 1, message: 'failed' } });
      expect(harness.setters[1]).toHaveBeenLastCalledWith(null);
    });
  }

  it('ignores messages after cancellation', async () => {
    const hook = useCompressor();
    await hook.start(file, config);
    const worker = MockWorker.instance;
    hook.cancel();
    worker.onmessage!({ data: { type: 'progress', id: 1 } });
    expect(harness.setters[1]).toHaveBeenLastCalledWith(null);
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('clears progress when reading fails', async () => {
    const hook = useCompressor();
    await hook.start({ arrayBuffer: () => Promise.reject(new Error('read')) } as unknown as File, config);
    expect(harness.setters[1]).toHaveBeenLastCalledWith(null);
  });
});
