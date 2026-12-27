import {MotionArt} from '../../components/MotionArt';
import {useRef,useState,type CSSProperties,type PointerEvent,type ReactNode} from 'react';
import {Maximize2,Minus,Minimize2,X} from 'lucide-react';

export type LabApp='folder'|'desk'|'editor'|'tutorial';
export type WindowEntry={id:LabApp;minimized:boolean;maximized:boolean};
type WindowAction={type:'open'|'focus'|'minimize'|'maximize'|'close';id:LabApp}|{type:'desktop'|'reset'};

export function labWindows(windows:WindowEntry[],action:WindowAction):WindowEntry[]{
  if(action.type==='desktop')return windows.map(window=>({...window,minimized:true}));
  if(action.type==='reset')return [];
  if(!('id' in action))return windows;
  const {id,type}=action;
  const current=windows.find(window=>window.id===id);
  const others=windows.filter(window=>window.id!==id);
  if(type==='close')return others;
  if(type==='open')return [...others,{id,minimized:false,maximized:current?.maximized??false}];
  if(!current)return windows;
  if(type==='focus')return windows.at(-1)===current?windows:[...others,current];
  if(type==='maximize')return [...others,{...current,maximized:!current.maximized}];
  return windows.map(window=>window.id===id?{...window,minimized:true}:window);
}

type Bounds={left:number;top:number;width:number;height:number};
type Props={
  entry:WindowEntry;title:string;depth:number;active:boolean;icon:ReactNode;status?:string;children:ReactNode;
  focus:()=>void;minimize:()=>void;maximize:()=>void;close:()=>void;
};

export default function LabWindow({entry,title,depth,active,icon,status,children,focus,minimize,maximize,close}:Props){
  const windowRef=useRef<HTMLElement>(null);
  const [bounds,setBounds]=useState<Bounds>();
  const drag=useRef<{id:number;x:number;y:number;bounds:Bounds;mode:'move'|'resize';scale:number}|null>(null);
  const placement:CSSProperties={zIndex:depth+2};
  if(bounds)Object.assign(placement,{
    '--placed-left':bounds.left+'px','--placed-top':bounds.top+'px',
    '--placed-width':bounds.width+'px','--placed-height':bounds.height+'px',
  });

  function start(event:PointerEvent<HTMLElement>,mode:'move'|'resize'){
    const node=windowRef.current,desktop=node?.parentElement;
    if(!desktop||!node||entry.maximized||event.button!==0||window.matchMedia('(max-width: 680px)').matches||
      (event.target instanceof Element&&event.target.closest('button')))return;
    event.preventDefault();
    const area=desktop.getBoundingClientRect(),rect=node.getBoundingClientRect();
    const scale=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,mode,scale,bounds:{
      left:(rect.left-area.left)/scale,top:(rect.top-area.top)/scale,width:rect.width/scale,height:rect.height/scale,
    }};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event:PointerEvent<HTMLElement>){
    const desktop=windowRef.current?.parentElement,gesture=drag.current;
    if(!desktop||!gesture||gesture.id!==event.pointerId)return;
    const {bounds:origin,mode}=gesture;
    const dx=(event.clientX-gesture.x)/gesture.scale,dy=(event.clientY-gesture.y)/gesture.scale;
    if(mode==='move'){
      setBounds({...origin,left:Math.max(0,Math.min(origin.left+dx,desktop.clientWidth-origin.width)),top:Math.max(0,Math.min(origin.top+dy,desktop.clientHeight-origin.height))});
      return;
    }
    const width=desktop.clientWidth-origin.left,height=desktop.clientHeight-origin.top;
    setBounds({...origin,width:Math.min(width,Math.max(340,origin.width+dx)),height:Math.min(height,Math.max(230,origin.height+dy))});
  }

  return <section ref={windowRef} aria-label={title+' window'} hidden={entry.minimized} onPointerDown={focus}
    className={'lab-window lab-app-window app-'+entry.id+(active?' is-active':'')+(entry.maximized?' is-maximized':'')}
    style={placement}>
    <header className="lab-window-bar" onDoubleClick={event=>{if(event.target instanceof Element&&!event.target.closest('button'))maximize();}}
      onPointerDown={event=>start(event,'move')} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}}>
      <span className="lab-window-title">{icon}{title}</span>
      {status&&<span className="lab-window-status" role="status">{status.startsWith("Saving")&&<MotionArt scene="cloud"/>}{status}</span>}
      <div className="lab-window-actions" aria-label={title+' controls'}>
        <button type="button" aria-label={'Minimize '+title} title="Minimize" onClick={minimize}><Minus size={17}/></button>
        <button type="button" aria-label={(entry.maximized?'Restore ':'Maximize ')+title} title={entry.maximized?'Restore size':'Maximize'} onClick={maximize}>{entry.maximized?<Minimize2 size={15}/>:<Maximize2 size={15}/>}</button>
        <button type="button" className="close" aria-label={'Close '+title} title="Close" onClick={close}><X size={18}/></button>
      </div>
    </header>
    <div className="lab-window-content">{children}</div>
    {!entry.maximized&&<span aria-hidden="true" className="lab-window-resizer" onPointerDown={event=>start(event,'resize')}
      onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}}/>}
  </section>;
}
