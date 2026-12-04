import loaderCode from 'pyodide/pyodide.mjs?raw';
import glueCode from 'pyodide/pyodide.asm.js?raw';
import wasmUrl from 'pyodide/pyodide.asm.wasm?url&no-inline';
import stdlibUrl from 'pyodide/python_stdlib.zip?url&no-inline';
import lock from 'pyodide/pyodide-lock.json?raw';

export type PythonResult={exitCode:number;stdout:string;stderr:string;timedOut:boolean};
export type PythonPracticeCase={label:string;stdin:string;expected:string};
type Assets={loader:ArrayBuffer;glue:ArrayBuffer;wasm:ArrayBuffer;stdlib:ArrayBuffer;lock:string};

let runtime:Promise<Assets>|undefined;
function loadAssets(){
  const download=async(url:string)=>{
    const response=await fetch(url,{signal:AbortSignal.timeout(40_000)});
    if(!response.ok)throw new Error('Could not load the Python runtime. Try again.');
    return response;
  };
  const encode=(code:string)=>new TextEncoder().encode(code).buffer;
  runtime??=Promise.all([
    download(wasmUrl).then(response=>response.arrayBuffer()),
    download(stdlibUrl).then(response=>response.arrayBuffer()),
  ]).then(([wasm,stdlib])=>({loader:encode(loaderCode),glue:encode(glueCode),wasm,stdlib,lock}))
    .catch(error=>{runtime=undefined;throw error;});
  return runtime;
}

export async function runBrowserPython(frameUrl:string,source:string,stdin:string,signal:AbortSignal):Promise<PythonResult>{
  if(!source.trim())throw new Error('Enter Python code before running it.');
  signal.throwIfAborted();
  const {loader,glue,wasm,stdlib,lock}=await loadAssets();
  signal.throwIfAborted();
  const assets={loader:loader.slice(0),glue:glue.slice(0),wasm:wasm.slice(0),stdlib:stdlib.slice(0),lock};
  return new Promise((resolve,reject)=>{
    const frame=document.createElement('iframe');
    const {port1,port2}=new MessageChannel();
    let sent=false;
    const unavailable=()=>finish(new Error('The browser could not start Python. Try again in an up-to-date browser.'));
    const abort=()=>finish(signal.reason);
    const timeout=window.setTimeout(unavailable,24_000);
    function finish(error:unknown,result?:PythonResult){
      window.clearTimeout(timeout);
      signal.removeEventListener('abort',abort);
      frame.remove();
      port1.close();
      if(!sent)port2.close();
      if(result)resolve(result);else reject(error);
    }
    port1.onmessage=({data})=>{
      if(data?.type==='unavailable'){unavailable();return;}
      const result=data?.result;
      if(data?.type!=='result'||!Number.isInteger(result?.exitCode)||typeof result.stdout!=='string'||
          typeof result.stderr!=='string'||typeof result.timedOut!=='boolean')return unavailable();
      finish(null,{exitCode:result.exitCode,stdout:result.stdout.slice(0,12000),
        stderr:result.stderr.slice(0,12000),timedOut:result.timedOut});
    };
    frame.hidden=true;
    frame.title='Python execution sandbox';
    frame.sandbox.add('allow-scripts');
    frame.referrerPolicy='no-referrer';
    frame.addEventListener('load',()=>{
      if(sent)return;
      if(!frame.contentWindow){unavailable();return;}
      try{
        frame.contentWindow.postMessage({type:'dinterns-python',job:{assets,source,stdin}},'*',
          [port2,assets.loader,assets.glue,assets.wasm,assets.stdlib]);
        sent=true;
      }catch{unavailable();}
    });
    frame.addEventListener('error',unavailable);
    signal.addEventListener('abort',abort,{once:true});
    frame.src=frameUrl;
    document.body.append(frame);
  });
}
