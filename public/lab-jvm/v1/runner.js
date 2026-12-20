import {compileAndRun} from './compiler.js';

self.onmessage=async ({data:{assets,language,source,stdin}})=>{
  try{
    const result=await compileAndRun(assets,language,source,stdin);
    self.postMessage(result);
  }catch(error){
    const message=error?.message||String(error);
    self.postMessage({stdout:'',stderr:message.slice(0,3000),exitCode:1,timedOut:false});
  }
};
