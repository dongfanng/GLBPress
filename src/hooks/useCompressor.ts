import { useCallback, useEffect, useRef, useState } from 'react';
import type { CompressionConfig, ProgressMessage, ResultMessage, WorkerMessage } from '../types/compression';
export function useCompressor() {
 const workerRef=useRef<Worker | null>(null), idRef=useRef(0);
 const [running,setRunning]=useState(false), [progress,setProgress]=useState<ProgressMessage | null>(null), [result,setResult]=useState<ResultMessage | null>(null), [error,setError]=useState<string | null>(null);
 const cancel=useCallback(()=>{ idRef.current++; workerRef.current?.terminate(); workerRef.current=null; setRunning(false); setProgress(null); },[]);
 useEffect(()=>()=>{idRef.current++; workerRef.current?.terminate();},[]);
 const start=useCallback(async(file:File, config:CompressionConfig)=>{
  cancel(); const id=idRef.current; setRunning(true); setResult(null); setError(null);
  try {
   const buffer=await file.arrayBuffer(); if(id!==idRef.current) return;
   const worker=new Worker(new URL('../worker/compression.worker.ts',import.meta.url),{type:'module'}); workerRef.current=worker;
   worker.onmessage=(event:MessageEvent<WorkerMessage>)=>{
    const message=event.data; if(message.id!==idRef.current) return;
    if(message.type==='progress') setProgress(message);
    else {setRunning(false); worker.terminate(); workerRef.current=null; if(message.type==='result') setResult(message); else setError(message.message);}
   };
   worker.onerror=event=>{if(id!==idRef.current)return; setRunning(false); setError(event.message || 'Worker 运行失败'); worker.terminate(); workerRef.current=null;};
   worker.postMessage({type:'compress',id,buffer,config},[buffer]);
  } catch(e) { if(id===idRef.current){setRunning(false); setError(e instanceof Error?e.message:String(e));} }
 },[cancel]);
 const reset=useCallback(()=>{cancel();setResult(null);setError(null);},[cancel]);
 return {running,progress,result,error,start,cancel,reset};
}
