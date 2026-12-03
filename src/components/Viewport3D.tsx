import { Grid3X3, Upload } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Dropzone } from './Dropzone';
import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

type Viewer = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; controls: OrbitControls; loader: GLTFLoader; draco: DRACOLoader; ktx: KTX2Loader | null; groups: [THREE.Object3D | null,THREE.Object3D | null]; token: number[] };
function disposeModel(model: THREE.Object3D) {
 const geometries=new Set<THREE.BufferGeometry>(), materials=new Set<THREE.Material>(), textures=new Set<THREE.Texture>();
 model.traverse(object=>{ const mesh=object as THREE.Mesh; if(mesh.geometry) geometries.add(mesh.geometry); if(mesh.material) for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]) materials.add(material); });
 for(const material of materials){ for(const value of Object.values(material)) if(value instanceof THREE.Texture) textures.add(value); material.dispose(); }
 for(const texture of textures){ const source=texture.source.data as {close?:()=>void} | undefined; source?.close?.(); texture.dispose(); } for(const geometry of geometries) geometry.dispose();
}
async function hasBasis(blob:Blob) {
 const header=await blob.slice(0,20).arrayBuffer(); if(header.byteLength<20) return false;
 const view=new DataView(header); const size=view.getUint32(12,true); if(view.getUint32(16,true)!==0x4e4f534a || size>blob.size-20) return false;
 const json=JSON.parse(await blob.slice(20,20+size).text()); return (json.extensionsUsed ?? []).includes('KHR_texture_basisu');
}
export function Viewport3D({original, compressed, onFile, onStats}:{original:File|null; compressed:Blob|null; onFile:(file:File)=>void; onStats:(stats:{meshes:number;vertices:number;triangles:number;textures:number})=>void}) {
 const host=useRef<HTMLDivElement>(null), viewer=useRef<Viewer|null>(null), fileInput=useRef<HTMLInputElement>(null), dragDepth=useRef(0), fileErrorTimer=useRef<number|null>(null); const [active,setActive]=useState<0|1>(0), [wire,setWire]=useState(false), [error,setError]=useState<string|null>(null), [dragging,setDragging]=useState(false), [fileError,setFileError]=useState<string|null>(null); const activeRef=useRef(active), wireRef=useRef(wire), statsRef=useRef(onStats); activeRef.current=active; wireRef.current=wire; statsRef.current=onStats;
 useEffect(()=>()=>{if(fileErrorTimer.current!==null)window.clearTimeout(fileErrorTimer.current);},[]);
 const choose=(candidate?:File)=>{
  if(!candidate)return;
  if(!/\.glb$/i.test(candidate.name)){
   setFileError('仅支持 .glb 格式文件');
   if(fileErrorTimer.current!==null)window.clearTimeout(fileErrorTimer.current);
   fileErrorTimer.current=window.setTimeout(()=>setFileError(null),3500);
   return;
  }
  setFileError(null);
  onFile(candidate);
 };
 useEffect(()=>{
  const isFileDrag=(e:globalThis.DragEvent)=>Boolean(e.dataTransfer&&Array.from(e.dataTransfer.types).includes('Files'));
  const reset=()=>{dragDepth.current=0;setDragging(false);};
  const onDragEnter=(e:globalThis.DragEvent)=>{if(!isFileDrag(e))return;e.preventDefault();dragDepth.current+=1;setDragging(true);};
  const onDragOver=(e:globalThis.DragEvent)=>{if(!isFileDrag(e))return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';};
  const onDragLeave=(e:globalThis.DragEvent)=>{if(!isFileDrag(e))return;e.preventDefault();dragDepth.current=Math.max(0,dragDepth.current-1);if(dragDepth.current===0)reset();};
  const onDrop=(e:globalThis.DragEvent)=>{if(!isFileDrag(e))return;e.preventDefault();reset();};
  window.addEventListener('dragenter',onDragEnter);
  window.addEventListener('dragover',onDragOver);
  window.addEventListener('dragleave',onDragLeave);
  window.addEventListener('drop',onDrop);
  window.addEventListener('dragend',reset);
  window.addEventListener('blur',reset);
  return ()=>{
   window.removeEventListener('dragenter',onDragEnter);
   window.removeEventListener('dragover',onDragOver);
   window.removeEventListener('dragleave',onDragLeave);
   window.removeEventListener('drop',onDrop);
   window.removeEventListener('dragend',reset);
   window.removeEventListener('blur',reset);
  };
 },[]);
 const handleViewportDrop=(e:DragEvent)=>{
  if(!Array.from(e.dataTransfer.types).includes('Files'))return;
  e.preventDefault();
  dragDepth.current=0;
  setDragging(false);
  choose(e.dataTransfer.files[0]);
 };
 const openPicker=()=>fileInput.current?.click();
 useEffect(()=>{
  const container=host.current!; const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,1,0.01,10000); camera.position.set(3,2,3);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); renderer.setClearColor(0x000000,0); renderer.setPixelRatio(Math.min(window.devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace; container.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff,0x46536a,2)); const light=new THREE.DirectionalLight(0xffffff,2.5); light.position.set(5,8,6); scene.add(light);
  const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true;
  const draco=new DRACOLoader(); draco.setDecoderPath(`${import.meta.env.BASE_URL}wasm/draco/`);
  const loader=new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  const state:Viewer={scene,camera,renderer,controls,loader,draco,ktx:null,groups:[null,null],token:[0,0]}; viewer.current=state;
  const resize=()=>{ const w=container.clientWidth,h=container.clientHeight; if(!w||!h)return; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix(); };
  const observer=new ResizeObserver(resize); observer.observe(container); resize(); let frame=0;
  const animate=()=>{frame=requestAnimationFrame(animate); controls.update(); renderer.render(scene,camera);}; animate();
  return ()=>{ state.token[0]++;state.token[1]++; cancelAnimationFrame(frame); observer.disconnect(); for(const group of state.groups) if(group)disposeModel(group); controls.dispose();draco.dispose();state.ktx?.dispose();renderer.dispose();renderer.domElement.remove();viewer.current=null; };
 },[]);
 useEffect(()=>{setActive(0);},[original]);
 useEffect(()=>{if(!compressed)setActive(0);},[compressed]);
 useEffect(()=>{
  const state=viewer.current; if(!state)return; const index=active; state.groups.forEach((group,i)=>{if(group) group.visible=i===index;});
 },[active,original,compressed]);
 useEffect(()=>{
  const state=viewer.current;if(!state)return;
  state.groups.forEach(group=>group?.traverse(obj=>{const mesh=obj as THREE.Mesh; if(mesh.material) for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material]) if('wireframe' in mat) (mat as THREE.MeshStandardMaterial).wireframe=wire;}));
 },[wire,active,original,compressed]);
 const load = (blob: Blob | null, index: 0 | 1) => {
  const state=viewer.current; if(!state)return; const token=++state.token[index];
  const old=state.groups[index]; if(old){state.scene.remove(old);disposeModel(old);state.groups[index]=null;}
  if(!blob)return;
  void (async()=>{ let url:string|null=null;
   try {
    if(await hasBasis(blob)){ if(!state.ktx){ const {KTX2Loader}=await import('three/examples/jsm/loaders/KTX2Loader.js'); if(!state.ktx){state.ktx=new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}wasm/basis/`).detectSupport(state.renderer);state.loader.setKTX2Loader(state.ktx);} } }
    if(token!==state.token[index])return;
    url=URL.createObjectURL(blob); const gltf=await state.loader.loadAsync(url); const group=gltf.scene;
    if(token!==state.token[index]){disposeModel(group);return;}
    group.traverse(obj=>{const mesh=obj as THREE.Mesh; if(mesh.material) for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material]) if('wireframe' in mat)(mat as THREE.MeshStandardMaterial).wireframe=wireRef.current;});
    state.groups[index]=group;group.visible=index===activeRef.current;state.scene.add(group);
    if(index===0){ let meshes=0,vertices=0,triangles=0; const textures=new Set<THREE.Texture>(); group.traverse(object=>{const mesh=object as THREE.Mesh; if(!mesh.isMesh)return;meshes++;const geometry=mesh.geometry; const count=geometry.getAttribute('position')?.count ?? 0;vertices+=count;triangles+=Math.floor((geometry.index?.count ?? count)/3);for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])for(const value of Object.values(mat))if(value instanceof THREE.Texture)textures.add(value);});statsRef.current({meshes,vertices,triangles,textures:textures.size}); const box=new THREE.Box3().setFromObject(group), center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3()); const radius=Math.max(size.x,size.y,size.z)||1;state.controls.target.copy(center); state.camera.position.copy(center).add(new THREE.Vector3(radius*1.4,radius,radius*1.4));state.camera.near=radius/1000;state.camera.far=radius*1000;state.camera.updateProjectionMatrix();state.controls.update();}
    setError(null);
   } catch(e){if(token===state.token[index])setError(e instanceof Error?e.message:String(e));}
   finally{if(url)URL.revokeObjectURL(url);}
  })();
  return ()=>{state.token[index]++;};
 };
 useEffect(()=>load(original,0),[original]);
 useEffect(()=>load(compressed,1),[compressed]);
 return <section className="viewport-shell" onDrop={handleViewportDrop}>
  <input ref={fileInput} type="file" accept=".glb" hidden onChange={e=>{choose(e.target.files?.[0]);e.currentTarget.value='';}}/>
  <div className="viewport-toolbar">
   <div><Button variant="ghost" className={active===0?'selected':''} onClick={()=>setActive(0)}>原模型</Button><Button variant="ghost" className={active===1?'selected':''} disabled={!compressed} onClick={()=>setActive(1)}>压缩后</Button></div>
   <div className="viewport-toolbar-right">
    <Button type="button" variant="ghost" className="viewport-replace-btn" onClick={openPicker} title={original?'更换 GLB 模型':'选择本地 GLB 模型'}><Upload size={13}/><span>{original?'更换模型':'上传模型'}</span></Button>
    <label><Grid3X3 size={14}/><Switch checked={wire} onCheckedChange={setWire}/> 线框</label>
   </div>
  </div>
  <div ref={host} className="viewport-canvas"/>
  {!original&&!dragging&&<div className="viewport-placeholder" onClick={openPicker} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPicker();}}}><span>上传 GLB 模型，开始预览</span><small>点击选择本地文件，或直接拖入 .glb</small></div>}
  {dragging&&<Dropzone hasFile={Boolean(original)}/>}
  {fileError&&!dragging&&<div className="viewport-toast" role="alert">{fileError}</div>}
  {original&&original.size>200*1024*1024&&<div className="viewport-notice"><Badge>大文件</Badge> 建议将纹理上限设为 2048 或更低</div>}
  {error&&<div className="viewport-error">预览失败：{error}</div>}
  {original&&<div className="viewport-hint">拖动旋转 · 右键平移 · 滚轮缩放</div>}
 </section>;
}
