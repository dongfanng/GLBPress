import { Box, Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from './components/ui/button';
import { ControlPanel, compressionPresets } from './components/ControlPanel';
import { MetricsPanel, formatBytes } from './components/MetricsPanel';
import { Viewport3D } from './components/Viewport3D';
import { useCompressor } from './hooks/useCompressor';
import { copyThreejsGuide, downloadThreejsGuide } from './lib/threejsGuide';
import { exportFilename } from './presets/compressionPresets';
import type { ModelStats, PresetId } from './types/compression';
export default function App(){
 const [file,setFile]=useState<File|null>(null),[preset,setPreset]=useState<PresetId>('balanced'),[config,setConfig]=useState({...compressionPresets.balanced}),[stats,setStats]=useState<ModelStats|null>(null),[resultPreset,setResultPreset]=useState<PresetId>('balanced'),[copyState,setCopyState]=useState<'idle'|'copied'|'failed'>('idle');
 const copyTimerRef=useRef<number|null>(null);
 const compressor=useCompressor(); const compressed=useMemo(()=>compressor.result?new Blob([compressor.result.buffer],{type:'model/gltf-binary'}):null,[compressor.result]);
 useEffect(()=>()=>{if(copyTimerRef.current!==null)window.clearTimeout(copyTimerRef.current);},[]);
 const select=(next:File)=>{compressor.reset();setFile(next);setStats(null);};
 const download=()=>{if(!compressed||!file)return;const url=URL.createObjectURL(compressed), a=document.createElement('a');a.href=url;a.download=exportFilename(file.name,resultPreset);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const handleCopyGuide=async()=>{const ok=await copyThreejsGuide();setCopyState(ok?'copied':'failed');if(copyTimerRef.current!==null)window.clearTimeout(copyTimerRef.current);copyTimerRef.current=window.setTimeout(()=>setCopyState('idle'),2000);};
 const copyLabel=copyState==='copied'?'已复制 Three.js 指南':copyState==='failed'?'复制失败':'复制 Three.js 指南 Markdown';
 const copyText=copyState==='copied'?'已复制':copyState==='failed'?'复制失败':'Three.js 指南';
 return <div className="app"><header className="topbar"><div className="brand"><span className="brand-mark"><Box size={19}/></span><strong>GLB<span>Press</span></strong></div>{file&&<div className="header-file" title={file.name}>{file.name} · {formatBytes(file.size)}</div>}<div className="header-right"><div className="header-note"><span/> 本地处理</div><div className="header-guide" role="group" aria-label="Three.js 接入说明"><Button type="button" variant="ghost" className={`header-guide-copy${copyState==='copied'?' copied':copyState==='failed'?' failed':''}`} onClick={handleCopyGuide} title={copyLabel} aria-label={copyLabel}><span>{copyText}</span>{copyState==='copied'?<Check size={13}/>:copyState==='failed'?<X size={13}/>:<Copy size={13}/>}</Button><Button type="button" variant="ghost" className="header-guide-download" onClick={downloadThreejsGuide} title="下载 Three.js 接入说明 (.md)" aria-label="下载 Three.js 接入说明 Markdown"><Download size={13}/></Button></div></div></header><main className="workspace"><aside className="left-panel"><ControlPanel preset={preset} config={config} onPreset={id=>{setPreset(id);setConfig({...compressionPresets[id]});}} onChange={setConfig}/></aside><Viewport3D original={file} compressed={compressed} onFile={select} onStats={next=>setStats(file?{...next,bytes:file.size}:null)}/><MetricsPanel file={file} stats={stats} running={compressor.running} progress={compressor.progress} result={compressor.result} error={compressor.error} onStart={()=>{if(file){setResultPreset(preset);void compressor.start(file,config);}}} onCancel={compressor.cancel} onDownload={download}/></main></div>;
}
