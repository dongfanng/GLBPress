import { describe, expect, it, vi } from 'vitest';
import { Document } from '@gltf-transform/core';
import { encodeKTX2 } from '../../src/worker/texture-ktx2';
vi.mock('ktx2-encoder', () => { throw new Error('KTX2 module loaded unexpectedly'); });
describe('KTX2 lazy loading',()=>{
 it('does not load the encoder for a document with no textures',async()=>{
  await expect(encodeKTX2(new Document(),'etc1s',1024,180)).resolves.toBeUndefined();
 });
});
