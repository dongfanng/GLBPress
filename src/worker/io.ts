import { WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

type DracoFactory = (options: Record<string, unknown>) => {
  then(callback: (module: unknown) => void): void;
};

export async function createIO(): Promise<WebIO> {
  const base = new URL(`${import.meta.env.BASE_URL}wasm/draco/`, self.location.href).href;

  const [encoderFactory, decoderFactory] = await Promise.all([
    import(/* @vite-ignore */ `${base}encoder.mjs`) as Promise<{ default: DracoFactory }>,
    import(/* @vite-ignore */ `${base}decoder.mjs`) as Promise<{ default: DracoFactory }>,
  ]);

  const initialize = (factory: DracoFactory) =>
    new Promise<{ module: unknown }>((resolve, reject) => {
      try {
        factory({
          locateFile: (name: string) => `${base}${name}`,
          onAbort: reject,
        }).then(module => resolve({ module }));
      } catch (error) {
        reject(error);
      }
    });

  const [encoder, decoder] = await Promise.all([
    initialize(encoderFactory.default),
    initialize(decoderFactory.default),
    MeshoptEncoder.ready,
    MeshoptDecoder.ready,
  ]);

  return new WebIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'draco3d.encoder': encoder.module,
    'draco3d.decoder': decoder.module,
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });
}
