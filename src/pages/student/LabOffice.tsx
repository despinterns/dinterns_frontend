import {MotionArt} from '../../components/MotionArt';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowRight,Monitor} from 'lucide-react';
import {Button} from '../../components/ui';

type Brief={title:string;brief:string;handoff?:string;steps:string[]};
type Props={
  manager:string;intro:string;level:string;task:Brief|null;handoff?:string;feedback?:string;
  accepted:boolean;busy:boolean;opening:boolean;accept:()=>void;openLaptop:(screen:HTMLElement)=>void;error:ReactNode;
};

const managerArt:Record<string,string>={'Maya Rao':'maya','Kabir Shah':'kabir','Isha Mehta':'isha'};
const keyRows=[
  ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','⏻'],
  ['~','1','2','3','4','5','6','7','8','9','0','−','=','⌫'],
  ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['Caps','A','S','D','F','G','H','J','K','L',';',"'",'Enter'],
  ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift','↑'],
  ['Ctrl','Fn','⊞','Alt','Space','Alt','Ctrl','←','↓','→'],
];
const wideKeys=new Set(['Tab','Caps','Shift','Enter','⌫']);

export default function LabOffice({manager,intro,level,task,handoff,feedback,accepted,busy,opening,accept,openLaptop,error}:Props){
  const [reading,setReading]=useState(false);
  const laptop=useRef<HTMLButtonElement>(null);
  const screen=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!accepted||busy||opening)return;
    const button=laptop.current;
    const frame=window.requestAnimationFrame(()=>{button?.scrollIntoView({block:'nearest'});button?.focus({preventScroll:true});});
    return ()=>window.cancelAnimationFrame(frame);
  },[accepted,busy,opening]);
  const portrait=Object.hasOwn(managerArt,manager)?managerArt[manager]:null;
  const initials=manager.split(' ').slice(0,2).map(part=>part[0]).join('');
  return <div className={'lab-office'+(opening?' lab-office-opening':'')}>
    <div className="lab-office-set">
      <div className="lab-office-sign"><img src="/logo.png" alt=""/><strong>DInterns</strong></div>
      {portrait&&<div className={'lab-office-person '+portrait} aria-hidden="true"/>}
      <div className="lab-office-desk">
        <div className="lab-desk-device">
          <div className="lab-desk-screen" ref={screen}>
            <span className="lab-desk-camera" aria-hidden="true"/>
            <img src="/logo.png" alt=""/><strong>DInterns Virtual Lab</strong>
            {opening?<span className="lab-desk-login" role="status"><MotionArt scene="boot"/> Signing in…</span>:
              <button ref={laptop} type="button" className="lab-desk-login" disabled={!accepted||busy} onClick={()=>{if(screen.current)openLaptop(screen.current);}}>Login</button>}
          </div>
          <div className="lab-desk-base" aria-hidden="true">
            <div className="lab-desk-keyboard">{keyRows.map((row,index)=><div className="lab-desk-key-row" key={index}>
              {row.map((key,position)=><span className={key==='Space'?'lab-key-space':wideKeys.has(key)?'lab-key-wide':undefined} key={position}>{key==='Space'?'':key}</span>)}
            </div>)}</div>
            <div className="lab-desk-trackpad"/>
          </div>
        </div>
      </div>
    </div>
    <aside className="lab-office-dialogue" aria-label="Manager briefing">
      <div className="lab-office-character">
        <div className="lab-manager-portrait" aria-hidden><div className={'lab-manager-face'+(portrait?' has-portrait '+portrait:'')}>{initials}</div></div>
        <div><p>Project Manager</p><h2>{manager}</h2></div>
      </div>
      {error}
      {accepted?<div className="lab-office-lines">
        <h3>{handoff?'Your next assignment':'Your desk is ready.'}</h3>
        <p>{handoff??'Open your laptop. The Task Folder has your brief, and you can send me your work from the Company Dashboard.'}</p>
        {feedback&&<blockquote className="lab-office-feedback"><strong>Latest manager feedback</strong><p>{feedback}</p></blockquote>}
      </div>:reading&&task?<div className="lab-office-lines" key="briefing">
        <p className="lab-office-level"><Monitor size={15}/> {level} assignment</p>
        <h3>{task.title}</h3><p>{task.brief}</p>
        {task.handoff&&<p>{task.handoff}</p>}
        <ol>{task.steps.map((step,index)=><li key={index}>{step}</li>)}</ol>
        <Button busy={busy} onClick={accept}>Accept Assignment <ArrowRight size={17}/></Button>
      </div>:<div className="lab-office-lines" key="welcome">
        <p>{intro}</p>
        <Button busy={busy} onClick={()=>setReading(true)}>Hear the Assignment <ArrowRight size={17}/></Button>
      </div>}
    </aside>
  </div>;
}
