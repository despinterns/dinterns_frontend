import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {CircleCheck,TriangleAlert,CircleAlert,Info,X} from 'lucide-react';
import './feedback.css';

const icons={success:CircleCheck,warning:TriangleAlert,error:CircleAlert,info:Info};
type Tone=keyof typeof icons;
type Notice={message:string;tone:Tone;id:number};
let serial=0;
export function toast(message:string,tone:Tone='success'){
  window.dispatchEvent(new CustomEvent('dinterns:toast',{detail:{message,tone}}));
}

function ToastItem({notice,remove}:{notice:Notice;remove:()=>void}){
  const {tone,message}=notice,Icon=icons[tone];
  const [closing,setClosing]=useState(false);
  useEffect(()=>{
    if(!closing)return;
    const timer=setTimeout(remove,180);
    return ()=>clearTimeout(timer);
  },[closing,remove]);
  return <div className={'notice-item notice-'+tone+(closing?' leaving':'')}>
    <span className="notice-icon"><Icon size={21}/></span>
    <span role={tone==='error'?'alert':'status'}>{message}</span>
    <button type="button" aria-label="Dismiss message" onClick={()=>setClosing(true)}><X size={17}/></button>
    <span className="notice-meter" onAnimationEnd={()=>setClosing(true)}/>
  </div>;
}

export function ToastRegion(){
  const [items,setItems]=useState<Notice[]>([]);
  useEffect(()=>{
    function receive(e:Event){
      const detail=(e as CustomEvent).detail;
      const {message,tone}=typeof detail==='string'?{message:detail,tone:'success'}:detail??{};
      if(typeof message!=='string'||!message||!Object.hasOwn(icons,tone))return;
      const item={message,tone,id:++serial};
      setItems(list=>[...list.filter(n=>n.message!==message).slice(-2),item]);
    }
    window.addEventListener('dinterns:toast',receive);
    return ()=>window.removeEventListener('dinterns:toast',receive);
  },[]);
  useEffect(()=>{
    if(!items.length)return;
    const observer=new MutationObserver(()=>{
      if(host()!==parent)setItems(prev=>[...prev]);
    });
    const parent=host();
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    return ()=>observer.disconnect();
  },[items]);
  function host(){return Array.from(document.querySelectorAll('dialog[open]')).at(-1)??document.fullscreenElement??document.body;}
  return items.length?createPortal(<div className="notice-stack">{items.map(item=>
    <ToastItem key={item.id} notice={item} remove={()=>setItems(list=>list.filter(n=>n.id!==item.id))}/>
  )}</div>,host()):null;
}
