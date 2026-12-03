import type { CompressionConfig, PresetId } from '../types/compression';
import { compressionPresets, isCustomConfig } from '../presets/compressionPresets';
const presets: {id:PresetId;name:string;detail:string}[]=[{id:'high-fidelity',name:'高保真',detail:'保留更多细节'}, {id:'balanced',name:'均衡',detail:'质量与体积兼顾'}, {id:'ultra-compact',name:'极致体积',detail:'更小的文件'}];
export function ControlPanel({preset,config,onPreset,onChange}:{preset:PresetId;config:CompressionConfig;onPreset:(id:PresetId)=>void;onChange:(config:CompressionConfig)=>void}){
 const set=<K extends keyof CompressionConfig>(key:K,value:CompressionConfig[K])=>onChange({...config,[key]:value});
 return <div className="control-panel"><div className="section-heading"><div><h2>压缩设置</h2></div>{isCustomConfig(preset,config)&&<span className="badge">已自定义</span>}</div>
 <div className="preset-list">{presets.map(item=><button key={item.id} className={`preset ${preset===item.id?'active':''}`} onClick={()=>onPreset(item.id)}><span><strong>{item.name}</strong><small>{item.detail}</small></span><span className="radio"/></button>)}</div>
 <details className="advanced"><summary>高级设置 <span>＋</span></summary><div className="advanced-fields">
 <label>几何算法<select value={config.geometry} onChange={e=>set('geometry',e.target.value as CompressionConfig['geometry'])}><option value="draco">Draco</option><option value="meshopt">Meshopt</option><option value="quantize">Quantize</option><option value="none">保持原样</option></select></label>
 <label className="check"><input type="checkbox" checked={config.simplify} onChange={e=>set('simplify',e.target.checked)}/> 启用网格减面</label>
 {config.simplify&&<><label>保留比例 <b>{Math.round(config.ratio*100)}%</b><input type="range" min="0.1" max="1" step="0.05" value={config.ratio} onChange={e=>set('ratio',Number(e.target.value))}/></label><label>误差阈值<input type="number" min="0" max="1" step="0.001" value={config.error} onChange={e=>set('error',Number(e.target.value))}/></label></>}
 <label>纹理格式<select value={config.textureFormat} onChange={e=>set('textureFormat',e.target.value as CompressionConfig['textureFormat'])}><option value="keep">保持原样</option><option value="webp">WebP</option><option value="etc1s">KTX2 · ETC1S</option><option value="uastc">KTX2 · UASTC</option></select></label>
 <label>最大纹理尺寸<select value={config.maxTextureSize??'original'} onChange={e=>set('maxTextureSize',e.target.value==='original'?null:Number(e.target.value))}><option value="original">原尺寸</option><option>4096</option><option>2048</option><option>1024</option></select></label>
 <label>纹理质量 <b>{config.quality}</b><input type="range" min="1" max={config.textureFormat==='etc1s'||config.textureFormat==='uastc'?255:100} value={config.quality} onChange={e=>set('quality',Number(e.target.value))}/></label>
 </div></details></div>;
}
export { compressionPresets };
