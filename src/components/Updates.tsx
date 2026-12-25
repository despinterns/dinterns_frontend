import {useEffect,useState} from 'react';
import {ArrowUpRight,ChevronLeft,ChevronRight,Megaphone,Sparkles} from 'lucide-react';
import {useData} from '../api/client';
import {Button,Fault,Loader,Modal,PageHeading} from './ui';
import './updates.css';

export type Announcement={
  _id:string;revision:number;kind:'update'|'promotion';title:string;body:string;
  startsAt:string;expiresAt:string;published:boolean;frequency:'once'|'session'|'manual';
  imageUrl:string;alt:string;link:string;linkLabel:string;
};
export const timeIST=(date:string)=>new Date(date).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
export function AnnouncementCard({item,preview=false}:{item:Announcement;preview?:boolean}){
  const promo=item.kind==='promotion';
  return <article className={'news-card '+(promo?'promo':'')}>
    {item.imageUrl&&<img src={item.imageUrl} alt={item.alt}/>}
    <div className="news-content">
      <strong>{promo?<Megaphone size={16}/>:<Sparkles size={16}/>}{promo?'Promotion':'Product update'}</strong>
      <h2>{item.title}</h2>
      {item.body&&<p>{item.body}</p>}
      {item.link&&item.linkLabel&&(preview?<Button type="button" disabled>{item.linkLabel}</Button>:<a className="btn primary" href={item.link}>{item.linkLabel}<ArrowUpRight size={17}/></a>)}
      {item.expiresAt&&<small>Until {timeIST(item.expiresAt)}</small>}
    </div>
  </article>;
}
function useUpdates(){
  const query=useData<{items:Announcement[];now:string}>('/updates',true,60000);
  const [clock,tick]=useState(Date.now);
  const now=Date.parse(query.data?.now||'')+Math.max(0,clock-query.dataUpdatedAt);
  const active=(query.data?.items||[]).filter(i=>Date.parse(i.expiresAt)>now);
  const end=Math.min(...active.map(i=>Date.parse(i.expiresAt)));
  useEffect(()=>{
    if(!isFinite(end))return;
    const timer=setTimeout(()=>tick(Date.now()),Math.min(60000,Math.max(1,end-now)));
    return ()=>clearTimeout(timer);
  },[now,end]);
  return {active,query};
}
const keyFor=(i:Announcement)=>'di-news-'+i._id+'-'+i.revision;
function seen(i:Announcement,mark=false){
  if(i.frequency==='manual')return true;
  try{
    const storage=i.frequency==='session'?sessionStorage:localStorage;
    if(mark)storage.setItem(keyFor(i),'1');
    return !!storage.getItem(keyFor(i));
  }catch{return false;}
}
export function UpdatePopup(){
  const {active}=useUpdates();
  const [ready,setReady]=useState(false),[index,setIndex]=useState(0),[closed,setClosed]=useState(false);
  const items=active.filter(i=>!seen(i));
  useEffect(()=>{
    if(ready||closed||!items.length)return;
    const timer=setInterval(()=>{if(!document.querySelector('dialog[open]'))setReady(true);},800);
    return ()=>clearInterval(timer);
  },[ready,closed,items.length]);
  if(!ready||closed||!items.length)return null;
  const position=Math.min(index,items.length-1),item=items[position];
  return <Modal title={item.kind==='promotion'?'Special offer':'What’s new'} close={()=>{items.forEach(i=>seen(i,true));setClosed(true);}}>
    <AnnouncementCard item={item}/>
    {items.length>1&&<div className="news-nav">
      <Button variant="secondary" aria-label="Previous" onClick={()=>setIndex((position+items.length-1)%items.length)}><ChevronLeft/></Button>
      <span>{position+1} of {items.length}</span>
      <Button variant="secondary" aria-label="Next" onClick={()=>setIndex((position+1)%items.length)}><ChevronRight/></Button>
    </div>}
  </Modal>;
}
export default function WhatsNew(){
  const {active,query}=useUpdates();
  return <div className="container news-page"><PageHeading title="What’s new">The latest DInterns updates and offers.</PageHeading>
    {query.isPending?<Loader/>:query.error?<Fault error={query.error}/>:!active.length?<p className="panel">No current announcements. Check back soon!</p>:
      <div className="news-grid">{active.map(item=><AnnouncementCard key={item._id} item={item}/>)}</div>}
  </div>;
}
