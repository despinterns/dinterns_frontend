import {useEffect,useRef,useState} from 'react';
import {Moon,Pause,Play,RotateCcw,Sun} from 'lucide-react';
import {Signing} from '../pages/student/Reissue';
import {MotionPanel} from './MotionLayer';
import {titles,type Scene} from './motion';
import './motion-preview.css';

const scenes=Object.keys(titles) as Scene[];
const groups=[['Account',0,7],['Internships',7,13],['Certificates',13,17],['Payments',17,21],['Virtual labs',21,27],['Administration',27,38],['Student tools',38,46]] as const;
export default function MotionPreview(){
  const [scene,select]=useState<Scene>(scenes.find(s=>s===location.hash.slice(1))||'brand');
  const [run,replay]=useState(0),[paused,pause]=useState(false),[slow,speed]=useState(false);
  const [dark,theme]=useState(document.documentElement.dataset.theme==='dark');
  const stage=useRef<HTMLDivElement>(null);
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';},[dark]);
  useEffect(()=>{
    const node=stage.current!;
    const svg=node.querySelector('svg');
    for(const animation of node.getAnimations({subtree:true})){
      animation.playbackRate=slow?.4:1;
      if(paused)animation.pause();else animation.play();
    }
    if(paused)svg?.pauseAnimations?.();else svg?.unpauseAnimations?.();
  },[paused,slow,scene,run]);
  function choose(s:Scene){
    history.replaceState(null,'','#'+s);select(s);pause(false);replay(n=>n+1);
  }
  return <main className="dm-gallery">
    <header><img width="42" src="/logo.png" alt="DInterns"/><h1>Animation preview</h1>
      <button className="btn secondary" onClick={()=>theme(!dark)}>{dark?<Sun/>:<Moon/>}Theme</button></header>
    <section>
      <div className="dm-stage" ref={stage}><div key={scene+run}>
        {scene==='reissue'?<div className="dm-box"><Signing/><strong>{titles[scene]}</strong></div>:<MotionPanel scene={scene}/>}
      </div></div>
      <nav>
        <button className="btn primary" onClick={()=>choose(scene)}><RotateCcw size={16}/>Replay</button>
        <button className="btn secondary" onClick={()=>pause(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>}{paused?'Play':'Pause'}</button>
        {scene!=='reissue'&&<button className="btn secondary" onClick={()=>speed(!slow)}>{slow?'Normal speed':'Slow motion'}</button>}
      </nav>
      <p>{scenes.indexOf(scene)+1} / {scenes.length} · Local preview only</p>
    </section>
    <aside>{groups.map(([label,from,to])=><div key={label}><h2>{label}</h2>
      {scenes.slice(from,to).map(s=><button key={s} aria-pressed={s===scene} onClick={()=>choose(s)}>{titles[s]}</button>)}
    </div>)}</aside>
  </main>;
}
