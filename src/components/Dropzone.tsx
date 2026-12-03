import { Upload, FileBox } from 'lucide-react';
import { Badge } from './ui/badge';
import { useRef, useState } from 'react';
export function Dropzone({file,onFile}:{file:File|null;onFile:(file:File)=>void}){
 const input=useRef<HTMLInputElement>(null); const [drag,setDrag]=useState(false), [error,setError]=useState('');
 const choose=(candidate?:File)=>{if(!candidate)return;if(!/\.glb$/i.test(candidate.name)){setError('仅支持 .glb 文件');return;}setError('');onFile(candidate);};
 return <div><div className={`dropzone ${drag?'dragging':''} ${file?'has-file':''}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);choose(e.dataTransfer.files[0]);}} onClick={()=>input.current?.click()} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.current?.click();}}}>
  <div className="upload-icon">{file?<FileBox size={18}/>:<Upload size={18}/>}</div><strong>{file?file.name:'拖放 GLB 文件到此处'}</strong><span>{file?'点击更换模型':'或点击选择本地文件'}</span>{!file&&<small>仅支持 .glb</small>}<input ref={input} type="file" accept=".glb" hidden onChange={e=>{choose(e.target.files?.[0]);e.currentTarget.value='';}}/>
 </div>{error&&<p className="error">{error}</p>}{file&&file.size>200*1024*1024&&<p className="notice"><Badge>大文件</Badge> 建议将纹理上限设为 2048 或更低。</p>}</div>;
}
