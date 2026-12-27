import {SupportPost} from './SupportPost';
import {useEffect,useRef,useState} from 'react';
import {X} from 'lucide-react';
import {subscribe,titles,type Scene} from './motion';
import {MotionArt} from './MotionArt';

const success=['paid','trophy','graduation','level'];
export function MotionPanel({scene,hide,delivered=true,finish}:{scene:Scene;hide?:()=>void;delivered?:boolean;finish?:()=>void}){
  const [slow,setSlow]=useState(false);
  useEffect(()=>{const timer=setTimeout(()=>setSlow(true),4800);return ()=>clearTimeout(timer);},[]);
  const done=success.includes(scene);
  return <div className={'dm-box'+(scene==='application'?' application-transfer':'')}>
    {hide&&<button className="dm-hide" type="button" onClick={hide} aria-label="Hide animation"><X size={17}/></button>}
    {scene==='support'?<SupportPost ready={delivered} finish={finish}/>:<MotionArt scene={scene}/>}
    <strong role="status">{titles[scene]}</strong>
    {!done&&!['application','letter','support','brand','card','error'].includes(scene)&&<small>{slow&&hide?'Still working. You can hide this animation.':'DInterns'}</small>}
  </div>;
}

export function MotionLayer(){
  const [current,set]=useState<{scene:Scene;id:number;ended?:boolean;delivered?:boolean;closed?:()=>void;leaving?:boolean}>();
  const layer=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    return subscribe(({scene,id,end,closed,delivered})=>{
      if(!end)set({scene,id});
      else set(prev=>prev?.id===id?{...prev,ended:true,closed,delivered}:prev);
    });
  },[]);
  useEffect(()=>{
    if(!current)return;
    const node=layer.current;
    if(node?.showPopover&&!node.matches(':popover-open'))node.showPopover();
    if(current.leaving){
      const t=setTimeout(()=>set(undefined),180);
      return ()=>clearTimeout(t);
    }
  },[current]);
  useEffect(()=>{
    if(!current?.ended||current.leaving)return;
    const {id,scene,closed}=current;
    const finish=()=>{
      set(prev=>prev?.id===id?{...prev,leaving:true}:prev);
      closed?.();
    };
    const animations=layer.current?.querySelector('.dm-art, .transfer-art, .support-post, .offer-envelope')?.getAnimations({subtree:true})??[];
    if(scene==='support'){
      if(!current.delivered||!animations.length){finish();return;}
      // Fallback when browser motion settings change during delivery.
      const timer=window.setTimeout(finish,5500);
      return ()=>clearTimeout(timer);
    }
    if(scene==='letter'){
      if(!closed||!animations.length){finish();return;}
      let active=true;
      // Let the paper rise once, hold it until the PDF arrives, then retrace the folds.
      void (async()=>{
        try{
          await Promise.all(animations.map(a=>a.finished));
          if(!active)return;
          for(const a of animations){a.playbackRate=-1.55;a.play();}
          await Promise.all(animations.map(a=>a.finished));
        }catch{/* Reduced motion or a removed animation. */}
        if(active)finish();
      })();
      return ()=>{active=false;closed();};
    }
    // Keep the first cycle visible without holding up API calls or subsequent polling.
    const remaining=animations.map(a=>{
      const timing=a.effect?.getComputedTiming();
      return timing?(timing.delay??0)+Number(timing.duration)-Number(a.currentTime):0;
    });
    // Spend less time blocking a completed action while keeping related tracks in sync.
    const left=Math.max(0,...remaining);
    const budget=scene==='card'?2000:scene==='application'?2200:1250;
    const speed=Math.max(1,left/budget);
    if(speed>1)for(const animation of animations)animation.playbackRate=speed;
    const timer=window.setTimeout(finish,left/speed);
    return ()=>clearTimeout(timer);
  },[current]);
  return current?<div popover="manual" className={'dm-layer'+(current.leaving?' dm-leave':'')} ref={layer}>
    <MotionPanel key={current.id} scene={current.scene} delivered={Boolean(current.delivered)}
      finish={()=>set(prev=>prev?.id===current.id?{...prev,leaving:true}:prev)}
      hide={['letter','card'].includes(current.scene)?undefined:()=>set(undefined)}/>
  </div>:null;
}
