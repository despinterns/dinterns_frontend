import {startMotion} from '../../components/motion';
import {lazy,Suspense,useState} from 'react';
import {Download,Play,Terminal} from 'lucide-react';
import {Fault,Field,Button,Loader} from '../../components/ui';
import {toolchains,type Toolchain} from '../public/VirtualLabs';

type RunResult={exitCode:number;stdout:string;stderr:string;timedOut:boolean};
const LabCodeInput=lazy(()=>import('./LabCodeInput'));

export default function LabToolchainEditor({toolchain,value,editable,change,save,run,check,checking,sampleInput,runnerEnabled,practice,guidance}:{
  toolchain:Toolchain;value:string;editable:boolean;change?:(value:string)=>void;save?:()=>void;
  run?:(source:string,stdin:string)=>Promise<RunResult>;check?:()=>void;checking?:boolean;sampleInput?:string;runnerEnabled?:boolean;practice?:boolean;guidance?:string[];
}){
  const {name,file}=toolchains[toolchain];
  const [input,setInput]=useState(sampleInput??'');
  const [result,setResult]=useState<RunResult|null>(null),[error,setError]=useState<unknown>(null),[busy,setBusy]=useState(false);
  const [wireframe,setWireframe]=useState<string|null>(null);
  const useInput=['c','cpp','python','java','kotlin'].includes(toolchain);
  async function execute(){
    if(!run)return;
    const stopAnimation=startMotion('code');
    setBusy(true);setError(null);setResult(null);
    try{setResult(await run(value,input));}
    catch(failure){if(!(failure instanceof DOMException&&failure.name==='AbortError'))setError(failure);}
    finally{stopAnimation();setBusy(false);}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([value],{type:'application/octet-stream'}));
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download=file;anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="lab-toolchain">
    <div className="lab-code-pane">
      <div className="lab-editor-toolbar"><strong>{file}</strong><span>{name}</span></div>
      <Suspense fallback={<Loader text="Opening editor…"/>}><LabCodeInput file="program" name={file} value={value} visible editable={editable} change={change} onBlur={save}/></Suspense>
    </div>
    <section className="lab-toolchain-console form-stack" aria-label="Toolchain console">
      <h3><Terminal size={16}/> {name}</h3>
      {editable&&useInput&&<Field label="Program input"><textarea value={input} maxLength={1800} onChange={event=>setInput(event.target.value)}/></Field>}
      {editable&&runnerEnabled===false&&<p>The isolated runner is unavailable on this server. You can download the file and run it with your local tool.</p>}
      {editable&&practice&&(toolchain==='java'||toolchain==='kotlin')?<details>
        <summary>{toolchain==='java'?'Java browser compiler':'Basic Kotlin practice translator'} · 25s limit · Supported features</summary>
        {toolchain==='java'?<p>Use public class Main and main(String[] args). TeaVM supports a subset of Java libraries. Scanner supports next, nextLine, nextInt, nextLong, nextDouble, hasNext and hasNextLine.</p>:
          <p>Use fun main() with braces and one statement per line. Try val, var, readln(), toInt(), if/else, repeat, while, ranges, simple functions and println. Practice translates to Java. Advanced Kotlin syntax and Android APIs are unavailable. Diagnostics may refer to generated Java.</p>}
      </details>:editable&&practice&&<p>{toolchain==='python'?'Python runs in your browser. The first run downloads the runtime from DInterns.':'Clang runs in your browser. The first run downloads the compiler from DInterns. Programs have a 4-second time limit.'}</p>}
      <div className="lab-editor-controls">
        {run&&<Button onClick={()=>void execute()} busy={busy} disabled={!editable||!runnerEnabled||checking}><Play size={15}/> Run {useInput?'program':'tool'}</Button>}
        {check&&<Button variant="secondary" onClick={check} busy={checking} disabled={!editable||!runnerEnabled||busy}>{practice?'Practice Checks':'Run Checks'}</Button>}
        {toolchain==='design'&&<Button variant="secondary" onClick={()=>setWireframe(value)}>Preview wireframe</Button>}
        <Button variant="secondary" onClick={download}><Download size={15}/> Download {file}</Button>
      </div>
      {error!=null&&<Fault error={error}/>}
      {result&&<div aria-live="polite">
        <strong>{result.timedOut?'Execution timed out':'Exit code '+result.exitCode}</strong>
        <pre>{[result.stdout,result.stderr].filter(Boolean).join('\n')||'No output.'}</pre>
      </div>}
      {wireframe!==null&&<img className="lab-wireframe" alt="Wireframe preview" src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(wireframe)}/>}
    </section>
    {guidance&&<details className="lab-toolchain-guide"><summary>Assignment guidance</summary><ol>{guidance.map((step,index)=><li key={index}>{step}</li>)}</ol></details>}
  </div>;
}
