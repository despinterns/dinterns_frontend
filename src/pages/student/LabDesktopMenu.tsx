import {useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react';
import {ArrowLeft,Check,Image,LogOut,Maximize,Minimize,Monitor,Type} from 'lucide-react';

const wallpapers=[['blue','DInterns Blue'],['night','Midnight'],['aurora','Aurora'],['office','DInterns Office']] as const;
const fonts=[['inter','DInterns Sans'],['system','System Sans'],['serif','Georgia'],['mono','Monospace']] as const;
export type DesktopPreferences={wallpaper:typeof wallpapers[number][0];font:typeof fonts[number][0]};
export type DesktopPoint={x:number;y:number};
export const defaultDesktopPreferences:DesktopPreferences={wallpaper:'blue',font:'inter'};

function preferenceKey(accountId:string){return 'dinterns.lab.desktop.'+accountId;}

export function readDesktopPreferences(accountId:string):DesktopPreferences{
  try{
    const value=JSON.parse(localStorage.getItem(preferenceKey(accountId))??'null');
    return {
      wallpaper:wallpapers.find(([id])=>id===value?.wallpaper)?.[0]??defaultDesktopPreferences.wallpaper,
      font:fonts.find(([id])=>id===value?.font)?.[0]??defaultDesktopPreferences.font,
    };
  }catch{return defaultDesktopPreferences;}
}

export function writeDesktopPreferences(accountId:string,preferences:DesktopPreferences){
  try{localStorage.setItem(preferenceKey(accountId),JSON.stringify(preferences));}catch{/* Keep the current choice when storage is unavailable. */}
}

type Props={
  point:DesktopPoint;preferences:DesktopPreferences;update:(preferences:DesktopPreferences)=>void;
  close:(restoreFocus?:boolean)=>void;exit:()=>void;showDesktop:()=>void;
  fullscreen:boolean;canFullscreen:boolean;toggleFullscreen:()=>void;busy:boolean;
};

export default function LabDesktopMenu({point,preferences,update,close,exit,showDesktop,fullscreen,canFullscreen,toggleFullscreen,busy}:Props){
  const [page,setPage]=useState<'main'|'wallpaper'|'font'>('main');
  const root=useRef<HTMLDivElement>(null);

  useLayoutEffect(()=>{
    const element=root.current;
    if(!element)return;
    function place(){
      if(!element)return;
      const margin=8,{width,height}=element.getBoundingClientRect();
      const scale=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
      element.style.left=Math.max(margin,Math.min(point.x,window.innerWidth-width-margin))/scale+'px';
      element.style.top=Math.max(margin,Math.min(point.y,window.innerHeight-height-margin))/scale+'px';
    }
    place();
    element.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    window.addEventListener('resize',place);
    return ()=>window.removeEventListener('resize',place);
  },[page,point]);

  function handleKey(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'||event.key==='ArrowLeft'&&page!=='main'){
      event.preventDefault();event.stopPropagation();
      if(page==='main'||event.key==='Escape')close();else setPage('main');
      return;
    }
    if(event.key==='Tab'){close(false);return;}
    if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
    event.preventDefault();
    const buttons=Array.from(root.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);
    if(!buttons.length)return;
    const active=buttons.findIndex(button=>button===document.activeElement);
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(active+(event.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
    buttons[next]?.focus();
  }

  return <div className="lab-context-menu" ref={root} role="menu" aria-label={page==='main'?'Laptop menu':page==='wallpaper'?'Wallpapers':'Font styles'} onKeyDown={handleKey}>
    {page==='main'?<>
      <button type="button" role="menuitem" onClick={()=>setPage('wallpaper')}><Image size={17}/> Change Wallpaper</button>
      <button type="button" role="menuitem" onClick={()=>setPage('font')}><Type size={17}/> Font Style</button>
      <div className="lab-context-divider" role="separator"/>
      <button type="button" role="menuitem" onClick={()=>{close(false);showDesktop();}}><Monitor size={17}/> Show Desktop</button>
      <button type="button" role="menuitem" disabled={!canFullscreen} onClick={()=>{close();toggleFullscreen();}}>
        {fullscreen?<Minimize size={17}/>:<Maximize size={17}/>} {fullscreen?'Leave Full Screen':'Enter Full Screen'}
      </button>
      <div className="lab-context-divider" role="separator"/>
      <button type="button" role="menuitem" className="lab-context-exit" disabled={busy} onClick={()=>{close(false);exit();}}><LogOut size={17}/> Exit</button>
    </>:<>
      <button type="button" role="menuitem" onClick={()=>setPage('main')}><ArrowLeft size={17}/> Back</button>
      <div className="lab-context-divider" role="separator"/>
      {page==='wallpaper'?wallpapers.map(([id,label])=><button key={id} type="button" role="menuitemradio" aria-checked={preferences.wallpaper===id}
        onClick={()=>update({...preferences,wallpaper:id})}><span aria-hidden className={'lab-wallpaper-swatch wallpaper-'+id}/>{label}{preferences.wallpaper===id&&<Check size={16} className="lab-context-tick"/>}</button>):
        fonts.map(([id,label])=><button key={id} type="button" role="menuitemradio" aria-checked={preferences.font===id} data-lab-font={id}
          onClick={()=>update({...preferences,font:id})}><span className="lab-font-sample" aria-hidden>Aa</span>{label}{preferences.font===id&&<Check size={16} className="lab-context-tick"/>}</button>)}
    </>}
  </div>;
}
