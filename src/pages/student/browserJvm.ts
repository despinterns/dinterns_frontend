const base='/lab-jvm/v1/';
const files=['compiler.wasm','compile-classlib-teavm.bin','runtime-classlib-teavm.bin'];

export async function createJvmPractice(language:'java'|'kotlin',signal:AbortSignal){
  const assets=await Promise.all(files.map(async name=>{
    const response=await fetch(base+name,{signal});
    if(!response.ok)throw Error('Compiler download failed. Check your connection and retry.');
    return response.arrayBuffer();
  }));
  type Result={exitCode:number;stdout:string;stderr:string;timedOut:boolean};
  return (source:string,stdin:string)=>new Promise<Result>((resolve,reject)=>{
    signal.throwIfAborted();
    if(source.length>50000||stdin.length>20000)throw Error('Use up to 50,000 source characters and 20,000 input characters.');
    const worker=new Worker(base+'runner.js',{type:'module'});
    function close(){
      clearTimeout(timer);
      worker.terminate();
      signal.removeEventListener('abort',cancel);
    }
    function cancel(){close();reject(signal.reason);}
    const timer=setTimeout(()=>{
      close();
      resolve({exitCode:1,stdout:'',stderr:'Compilation or execution exceeded 25 seconds. Check your loops.',timedOut:true});
    },25000);
    signal.addEventListener('abort',cancel,{once:true});
    worker.onmessage=event=>{close();resolve(event.data);};
    worker.onerror=()=>{close();reject(Error('Could not load the compiler worker. Try a current browser with WebAssembly GC.'));};
    worker.postMessage({assets,language,source,stdin});
  });
}
