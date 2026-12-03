import { describe, expect, it } from 'vitest';
import { Document } from '@gltf-transform/core';
import { compressionPresets } from '../../src/presets/compressionPresets';
import { cleanGeometry, compressGeometry } from '../../src/worker/geometry';
function grid() {
 const doc=new Document(), buffer=doc.createBuffer(), positions:number[]=[], indices:number[]=[];
 for(let y=0;y<=10;y++) for(let x=0;x<=10;x++) positions.push(x,y,0);
 for(let y=0;y<10;y++) for(let x=0;x<10;x++){const a=y*11+x; indices.push(a,a+1,a+11,a+1,a+12,a+11);}
 const position=doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer);
 const index=doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buffer);
 const mesh=doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION',position).setIndices(index));
 doc.createScene().addChild(doc.createNode().setMesh(mesh)); return doc;
}
describe('geometry transforms',()=>{
 for (const [mode, extension] of [['draco','KHR_draco_mesh_compression'],['meshopt','EXT_meshopt_compression'],['quantize','KHR_mesh_quantization'],['none',null]] as const) {
  it(`handles ${mode}`,async()=>{
   const doc=grid(), config={...compressionPresets['web-standard'],geometry:mode};
   await cleanGeometry(doc,config); await compressGeometry(doc,config);
   const names=doc.getRoot().listExtensionsUsed().map(e=>e.extensionName);
   if (extension) expect(names).toContain(extension); else expect(names).toEqual([]);
   expect(doc.getRoot().listMeshes()).toHaveLength(1);
  });
 }
 it('reduces a grid in place when simplification is enabled',async()=>{
  const doc=grid(); await cleanGeometry(doc,{...compressionPresets['web-standard'],simplify:true,ratio:0.6,error:0.01});
  expect(doc.getRoot().listMeshes()[0].listPrimitives()[0].getIndices()!.getCount()).toBeLessThan(600);
 });
});
