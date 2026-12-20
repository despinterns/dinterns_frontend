type Language='c'|'cpp';
type Result={exitCode:number;stdout:string;stderr:string;timedOut:boolean};

// One worker per Run or Practice Checks. Reuse the compiled module for each
// practice input, while the worker creates fresh program memory on every run.
export function createBrowserCC(lang:Language,signal:AbortSignal){
  let worker:Worker|undefined;
  function dispose(){worker?.terminate();worker=undefined;}
  async function run(source:string,stdin:string):Promise<Result>{
    signal.throwIfAborted();
    if(!source.trim())throw new Error('Enter your code before running it.');
    if(source.length>64000)throw new Error('Keep your source under 64,000 characters.');
    const current=worker??=new Worker('/lab-cc/v1/runner.js',{type:'module'});
    return new Promise((resolve,reject)=>{
      const abort=()=>fail(signal.reason);
      let timer=window.setTimeout(()=>fail(new Error('Compiler loading or compilation timed out. Check your connection and try again.')),120000);
      function clean(){
        clearTimeout(timer);
        signal.removeEventListener('abort',abort);
        current.onmessage=null;
        current.onerror=null;
      }
      function fail(error:unknown){clean();dispose();reject(error);}
      signal.addEventListener('abort',abort,{once:true});
      current.onerror=()=>fail(new Error('Could not load the browser compiler. Check your connection and try again.'));
      current.onmessage=({data})=>{
        if(data.failure)return fail(new Error(data.failure));
        if(data.running){
          clearTimeout(timer);
          timer=window.setTimeout(()=>{
            clean();dispose();
            resolve({exitCode:1,stdout:'',stderr:'Execution stopped after 4 seconds.',timedOut:true});
          },4000);
          return;
        }
        clean();
        resolve(data);
      };
      current.postMessage({source,lang,stdin});
    });
  }
  return {run,dispose};
}
