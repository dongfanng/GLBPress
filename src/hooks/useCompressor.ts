import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CompressionConfig,
  ProgressMessage,
  ResultMessage,
  WorkerMessage,
} from '../types/compression';

export function useCompressor() {
  const workerRef = useRef<Worker | null>(null);
  const idRef = useRef(0);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ProgressMessage | null>(null);
  const [result, setResult] = useState<ResultMessage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancel = useCallback(() => {
    idRef.current++;
    workerRef.current?.terminate();
    workerRef.current = null;
    setRunning(false);
    setProgress(null);
  }, []);

  useEffect(() => {
    return () => {
      idRef.current++;
      workerRef.current?.terminate();
    };
  }, []);

  const start = useCallback(
    async (file: File, config: CompressionConfig) => {
      cancel();
      const id = idRef.current;
      setRunning(true);
      setResult(null);
      setError(null);

      try {
        const buffer = await file.arrayBuffer();
        if (id !== idRef.current) return;

        const worker = new Worker(
          new URL('../worker/compression.worker.ts', import.meta.url),
          { type: 'module' },
        );
        workerRef.current = worker;

        worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
          const message = event.data;
          if (message.id !== idRef.current) return;

          if (message.type === 'progress') {
            setProgress(message);
            return;
          }

          setRunning(false);
          setProgress(null);
          worker.terminate();
          workerRef.current = null;
          if (message.type === 'result') {
            setResult(message);
          } else {
            setError(message.message);
          }
        };

        worker.onerror = event => {
          if (id !== idRef.current) return;
          setRunning(false);
          setProgress(null);
          setError(event.message || 'Worker 运行失败');
          worker.terminate();
          workerRef.current = null;
        };

        worker.postMessage({ type: 'compress', id, buffer, config }, [buffer]);
      } catch (err) {
        if (id === idRef.current) {
          setRunning(false);
          setProgress(null);
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    },
    [cancel],
  );

  const reset = useCallback(() => {
    cancel();
    setResult(null);
    setError(null);
  }, [cancel]);

  return { running, progress, result, error, start, cancel, reset };
}
