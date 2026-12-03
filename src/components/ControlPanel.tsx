import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { CompressionConfig, PresetId } from '../types/compression';
import { compressionPresets, isCustomConfig } from '../presets/compressionPresets';
import { Badge } from './ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
const presets: {id:PresetId;name:string;detail:string}[]=[{id:'high-fidelity',name:'高保真',detail:'保留更多细节'}, {id:'balanced',name:'均衡',detail:'质量与体积兼顾'}, {id:'ultra-compact',name:'极致体积',detail:'更小的文件'}];
export function ControlPanel({preset,config,onPreset,onChange}:{preset:PresetId;config:CompressionConfig;onPreset:(id:PresetId)=>void;onChange:(config:CompressionConfig)=>void}){
 const [open,setOpen]=useState(false);
 const set=<K extends keyof CompressionConfig>(key:K,value:CompressionConfig[K])=>onChange({...config,[key]:value});
 return <div className="control-panel"><div className="section-heading"><h2>压缩设置</h2>{isCustomConfig(preset,config)&&<Badge>已自定义</Badge>}</div>
 <div className="preset-list">{presets.map(item=><button key={item.id} className={`preset ${preset===item.id?'active':''}`} onClick={()=>onPreset(item.id)}><span><strong>{item.name}</strong><small>{item.detail}</small></span><span className="radio"/></button>)}</div>
 <Collapsible open={open} onOpenChange={setOpen} className="advanced"><CollapsibleTrigger className="advanced-trigger">高级设置 <ChevronDown size={15} className={open?'expanded':''}/></CollapsibleTrigger><CollapsibleContent className="advanced-fields">
 <label>几何算法<Select value={config.geometry} onValueChange={value=>set('geometry',value as CompressionConfig['geometry'])}><SelectTrigger aria-label="几何算法"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="draco">Draco</SelectItem><SelectItem value="meshopt">Meshopt</SelectItem><SelectItem value="quantize">Quantize</SelectItem><SelectItem value="none">保持原样</SelectItem></SelectContent></Select></label>
 <label className="check"><Switch checked={config.simplify} onCheckedChange={value=>set('simplify',value)}/> 启用网格减面</label>
 {config.simplify&&<><label>保留比例 <b>{Math.round(config.ratio*100)}%</b><Slider aria-label="保留比例" min={0.1} max={1} step={0.05} value={[config.ratio]} onValueChange={([value])=>set('ratio',value)}/></label><label>误差阈值<input type="number" min="0" max="1" step="0.001" value={config.error} onChange={e=>set('error',Number(e.target.value))}/></label></>}
 <label>纹理格式<Select value={config.textureFormat} onValueChange={value=>set('textureFormat',value as CompressionConfig['textureFormat'])}><SelectTrigger aria-label="纹理格式"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="keep">保持原样</SelectItem><SelectItem value="webp">WebP</SelectItem><SelectItem value="etc1s">KTX2 · ETC1S</SelectItem><SelectItem value="uastc">KTX2 · UASTC</SelectItem></SelectContent></Select></label>
 <label>最大纹理尺寸<Select value={String(config.maxTextureSize??'original')} onValueChange={value=>set('maxTextureSize',value==='original'?null:Number(value))}><SelectTrigger aria-label="最大纹理尺寸"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="original">原尺寸</SelectItem><SelectItem value="4096">4096</SelectItem><SelectItem value="2048">2048</SelectItem><SelectItem value="1024">1024</SelectItem></SelectContent></Select></label>
 <label>纹理质量 <b>{config.quality}</b><Slider aria-label="纹理质量" min={1} max={config.textureFormat==='etc1s'||config.textureFormat==='uastc'?255:100} value={[config.quality]} onValueChange={([value])=>set('quality',value)}/></label>
 </CollapsibleContent></Collapsible></div>;
}
export { compressionPresets };
