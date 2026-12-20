import {readFileSync,readdirSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import type {Plugin} from 'vite';

const resolve=createRequire(import.meta.url).resolve;
const compiler=dirname(resolve('browsercc'));
const wasi=dirname(resolve('@bjorn3/browser_wasi_shim'));
const base='lab-cc/v1/';
const files=new Map<string,string>([
  ['runner.js',join(process.cwd(),'src/pages/student/cc-runner.js')],
  ['compiler-license.txt',join(compiler,'../LICENSE')],
  ['wasi-license.txt',join(wasi,'../LICENSE-MIT')],
]);
for(const file of ['index.js','clang.js','lld.js','clang.wasm','lld.wasm','sysroot.tar']){
  files.set(file.endsWith('.js')?file:file+'.bin',join(compiler,file));
}
for(const file of readdirSync(wasi).filter(name=>name.endsWith('.js')))files.set('wasi/'+file,join(wasi,file));

function asset(name:string){
  const data=readFileSync(files.get(name)!);
  // browsercc 0.1.1 uses clang++ for both languages. Clang applies -x only
  // to subsequent inputs, so pass our flags before the source filename.
  if(name==='index.js'){
    const driver=data.toString();
    const order='[inputName, ...flags, "-###"]';
    if(!driver.includes(order))throw Error('Review browsercc driver argument order before upgrading');
    return Buffer.from(driver.replace(order,'[...flags, inputName, "-###"]'));
  }
  return name.endsWith('.bin')?gzipSync(data,{level:5}):data;
}

// Keep the compiler out of the application bundle and preserve its relative asset URLs.
export function ccAssets():Plugin{
  return {
    name:'lab-cc-assets',
    configureServer(server){
      server.middlewares.use('/'+base,(req,res,next)=>{
        const name=req.url?.slice(1).split('?')[0]??'';
        if(!files.has(name))return next();
        res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':'application/octet-stream');
        res.end(asset(name));
      });
    },
    generateBundle(){
      for(const name of files.keys())this.emitFile({type:'asset',fileName:base+name,source:asset(name)});
    },
  };
}
