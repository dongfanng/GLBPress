import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const copies = [
  ['node_modules/three/examples/jsm/libs/draco/gltf', 'public/wasm/draco'],
  ['node_modules/three/examples/jsm/libs/basis', 'public/wasm/basis'],
  ['node_modules/draco3dgltf/draco_encoder.wasm', 'public/wasm/draco/draco_encoder.wasm'],
  ['node_modules/draco3dgltf/draco_decoder_gltf.wasm', 'public/wasm/draco/draco_decoder_gltf.wasm'],
  ['node_modules/ktx2-encoder/dist/basis/basis_encoder.wasm', 'public/wasm/basis/basis_encoder.wasm'],
];
await mkdir('public/wasm/draco', { recursive: true });
await mkdir('public/wasm/basis', { recursive: true });
for (const [source, destination] of copies) await cp(source, destination, { recursive: true });
for (const [source, name, symbol] of [['node_modules/draco3dgltf/draco_encoder_gltf_nodejs.js', 'encoder.mjs', 'DracoEncoderModule'], ['public/wasm/draco/draco_wasm_wrapper.js', 'decoder.mjs', 'DracoDecoderModule']]) {
  const script = await readFile(source, 'utf8');
  await writeFile(`public/wasm/draco/${name}`, `${script}\nexport default ${symbol};\n`);
}
