// Dedicated module worker. The student program gets only WASI input and output,
 // with no preopened directories, environment, browser APIs or network handles.
import {compile} from './index.js';
import {WASI,File,OpenFile,ConsoleStdout} from './wasi/index.js';

const download=self.fetch.bind(self);
const resources=new Map();
// browsercc requests clang twice. Reuse the expanded bytes during this job.
self.fetch=async request=>{
  const url=new URL(request,self.location.href);
  const name=url.pathname.split('/').pop();
  if(!['clang.wasm','lld.wasm','sysroot.tar'].includes(name))throw Error('Unknown compiler asset');
  if(!resources.has(name))resources.set(name,(async()=>{
    const response=await download(new URL(name+'.bin',self.location.href),{credentials:'omit',cache:'force-cache'});
    if(!response.ok||!response.body)throw Error('Compiler download failed');
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  })());
  return new Response(await resources.get(name),{headers:{'Content-Type':name.endsWith('.wasm')?'application/wasm':'application/octet-stream'}});
};

let compiled;
self.onmessage=async({data:{source,lang,stdin}})=>{
  try{
    if(!compiled){
      const cpp=lang==='cpp';
      compiled=await compile({source,fileName:cpp?'main.cpp':'main.c',
        flags:['-x',cpp?'c++':'c',cpp?'-std=c++17':'-std=c17','-Wall','-Wextra','-fno-exceptions','-Wl,--max-memory=67108864']});
      resources.clear();
    }
    const {module,compileOutput}=compiled;
    if(!module){
      self.postMessage({exitCode:1,stdout:'',stderr:compileOutput.slice(0,12000),timedOut:false});
      return;
    }
    self.postMessage({running:true});
    let stdout='',stderr=compileOutput.slice(0,12000),remaining=12000;
    const sink=append=>{
      const decoder=new TextDecoder();
      return new ConsoleStdout(bytes=>{
        if(bytes.length>remaining)throw Error('Output limit reached (12 KB).');
        remaining-=bytes.length;
        append(decoder.decode(bytes,{stream:true}));
      });
    };
    const wasi=new WASI([lang==='cpp'?'main.cpp':'main.c'],[],[
      new OpenFile(new File(new TextEncoder().encode(stdin))),
      sink(text=>stdout+=text),sink(text=>stderr+=text)
    ]);
    let exitCode=1;
    try{
      const instance=await WebAssembly.instantiate(module,{wasi_snapshot_preview1:wasi.wasiImport});
      exitCode=wasi.start(instance);
    }catch(error){stderr+='\n'+error.message;}
    self.postMessage({exitCode,stdout,stderr:stderr.slice(0,12500),timedOut:false});
  }catch(error){
    self.postMessage({failure:'Could not compile. '+String(error.message).slice(0,300)});
  }
};
