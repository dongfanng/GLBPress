import { Box } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Separator } from './components/ui/separator';
import { Dropzone } from './components/Dropzone';
import { ControlPanel, compressionPresets } from './components/ControlPanel';
import { MetricsPanel, formatBytes } from './components/MetricsPanel';
import { Viewport3D } from './components/Viewport3D';
import { useCompressor } from './hooks/useCompressor';
import { exportFilename } from './presets/compressionPresets';
import type { ModelStats, PresetId } from './types/compression';
export default function App(){
 const [file,setFile]=useState<File|null>(null),[preset,setPreset]=useState<PresetId>('balanced'),[config,setConfig]=useState({...compressionPresets.balanced}),[stats,setStats]=useState<ModelStats|null>(null),[resultPreset,setResultPreset]=useState<PresetId>('balanced');
 const compressor=useCompressor(); const compressed=useMemo(()=>compressor.result?new Blob([compressor.result.buffer],{type:'model/gltf-binary'}):null,[compressor.result]);
 const select=(next:File)=>{compressor.reset();setFile(next);setStats(null);};
 const download=()=>{if(!compressed||!file)return;const url=URL.createObjectURL(compressed), a=document.createElement('a');a.href=url;a.download=exportFilename(file.name,resultPreset);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <div className="app"><header className="topbar"><div className="brand"><span className="brand-mark"><Box size={19}/></span><strong>GLB<span>Press</span></strong></div>{file&&<div className="header-file" title={file.name}>{file.name} · {formatBytes(file.size)}</div>}<div className="header-note"><span/> 本地处理</div></header><main className="workspace"><aside className="left-panel"><Dropzone file={file} onFile={select}/><Separator className="divider"/><ControlPanel preset={preset} config={config} onPreset={id=>{setPreset(id);setConfig({...compressionPresets[id]});}} onChange={setConfig}/></aside><Viewport3D original={file} compressed={compressed} onStats={next=>setStats(file?{...next,bytes:file.size}:null)}/><MetricsPanel file={file} stats={stats} running={compressor.running} progress={compressor.progress} result={compressor.result} error={compressor.error} onStart={()=>{if(file){setResultPreset(preset);void compressor.start(file,config);}}} onCancel={compressor.cancel} onDownload={download}/></main></div>;
}
