import { Download, Play, Square } from 'lucide-react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import type { ModelStats, ProgressMessage, ResultMessage } from '../types/compression';
const stages:Record<string,string>={parse:'解析模型',clean:'清理与减面',texture:'处理纹理',geometry:'压缩几何',serialize:'生成 GLB'};
export function formatBytes(n:number){if(!n)return '0 B';const units=['B','KB','MB','GB'],i=Math.min(3,Math.floor(Math.log(n)/Math.log(1024)));return `${(n/1024**i).toFixed(i?2:0)} ${units[i]}`;}
export function MetricsPanel({file,stats,running,progress,result,error,onStart,onCancel,onDownload}:{file:File|null;stats:ModelStats|null;running:boolean;progress:ProgressMessage|null;result:ResultMessage|null;error:string|null;onStart:()=>void;onCancel:()=>void;onDownload:()=>void}){
 const before=result?.before??stats, after=result?.after;
 return <aside className="metrics"><h2>压缩结果</h2>
 <div className="status-card"><div className="status-top"><span className={`status-dot ${running?'busy':''}`}/><strong><Badge>{running?(stages[progress?.stage??'parse']??'准备中'):result?'压缩完成':'准备就绪'}</Badge></strong><span>{running?`${Math.round(progress?.percent??0)}%`:result?'100%':''}</span></div><Progress className="progress-track" value={running?progress?.percent??0:result?100:0} aria-label="压缩进度"/><small>{running&&progress?.textureCount?`纹理 ${progress.textureIndex} / ${progress.textureCount}`:result?`耗时 ${(result.elapsedMs/1000).toFixed(1)} 秒`:'选择模型和压缩级别后开始'}</small></div>
 <div className="metrics-title">模型数据 <span>原始 / 压缩后</span></div><div className="metric-row"><span>文件体积</span><strong>{file?formatBytes(file.size):'—'} <i>/</i> {after?formatBytes(after.bytes):'—'}</strong></div><div className="metric-row"><span>体积减少</span><strong>{after&&file?`${((1-after.bytes/file.size)*100).toFixed(1)}%`:'—'}</strong></div><div className="metric-row"><span>网格</span><strong>{before?.meshes.toLocaleString()??'—'} <i>/</i> {after?.meshes.toLocaleString()??'—'}</strong></div><div className="metric-row"><span>顶点</span><strong>{before?.vertices.toLocaleString()??'—'} <i>/</i> {after?.vertices.toLocaleString()??'—'}</strong></div><div className="metric-row"><span>三角面</span><strong>{before?.triangles.toLocaleString()??'—'} <i>/</i> {after?.triangles.toLocaleString()??'—'}</strong></div><div className="metric-row"><span>纹理</span><strong>{before?.textures.toLocaleString()??'—'} <i>/</i> {after?.textures.toLocaleString()??'—'}</strong></div>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="actions">{running?<Button variant="secondary" onClick={onCancel}><Square size={14}/>取消压缩</Button>:<Button disabled={!file} onClick={onStart}><Play size={14}/>开始压缩</Button>}<Button variant="secondary" disabled={!result||running} onClick={onDownload}><Download size={14}/>下载 GLB</Button></div></aside>;
}
