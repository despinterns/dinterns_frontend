import {useEffect,useRef,useState} from 'react';
import {Bell} from 'lucide-react';
import {Link,useLocation} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {get,useAction,useData} from '../api/client';
import {day,type Notice,type Page} from '../types';
import {Button,Empty,Fault,Loader,Modal,Pagination} from './ui';

type Inbox=Page<Notice>&{unread:number};
function chime(context:AudioContext){
  for(const [delay,hz] of [[0,880],[.14,1318.5]]){
    const tone=context.createOscillator(),volume=context.createGain(),start=context.currentTime+delay;
    tone.frequency.value=hz;
    volume.gain.setValueAtTime(0,start);
    volume.gain.linearRampToValueAtTime(.085,start+.012);
    volume.gain.exponentialRampToValueAtTime(.0001,start+.75);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start+.8);
  }
}
export function Notifications(){
  const [open,setOpen]=useState(false),[page,setPage]=useState(1);
  const first=useData<{items:Pick<Notice,'_id'|'createdAt'|'readAt'|'popup'>[];unread:number}>('/notifications?summary=1',true,open?8000:15000);
  const popup=useData<Notice|null>('/notifications/pending-popup',Boolean(first.data?.unread));
  const [hidden,setHidden]=useState('');
  const announcement=popup.data&&popup.data._id!==hidden&&!open?popup.data:null;
  const path='/notifications?page='+page;
  const query=useQuery({queryKey:[path],queryFn:({signal})=>get<Inbox>(path,signal),enabled:open,staleTime:0});
  const count=first.data?.unread??0;
  const location=useLocation();
  const wrap=useRef<HTMLDivElement>(null),bell=useRef<HTMLButtonElement>(null);
  const audio=useRef<AudioContext|null>(null);
  const latest=useRef<string|undefined>(undefined),[ring,setRing]=useState('');
  useEffect(()=>{
    function enable(){
      if(!window.AudioContext)return;
      try{
        audio.current??=new AudioContext();
        if(audio.current.state==='suspended')void audio.current.resume().catch(()=>{});
      }catch{/* The visual alert still works. */}
    }
    document.addEventListener('pointerdown',enable);
    document.addEventListener('keydown',enable);
    return ()=>{
      document.removeEventListener('pointerdown',enable);
      document.removeEventListener('keydown',enable);
      void audio.current?.close().catch(()=>{});
      audio.current=null;
    };
  },[]);
  useEffect(()=>{
    if(!first.data)return;
    const item=first.data.items[0];
    const id=item?item.createdAt+'|'+item._id:'';
    if(latest.current!==undefined&&id>latest.current&&item&&!item.readAt){
      setRing(id);
      if(open)void query.refetch();
      if(item.popup&&popup.data===null)void popup.refetch();
      if(audio.current?.state==='running')chime(audio.current);
    }
    latest.current=id;
  },[first.data]);
  useEffect(()=>{setOpen(false);setSelected(null);},[location]);
  useEffect(()=>{
    if(!open&&!announcement)return;
    function dismiss(){setOpen(false);if(announcement)setHidden(announcement._id);}
    const outside=(e:Event)=>{if(!wrap.current?.contains(e.target as Node))dismiss();};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){dismiss();bell.current?.focus();}};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    document.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
      document.removeEventListener('keydown',escape);
    };
  },[open,announcement]);
  const [selected,setSelected]=useState<Notice|null>(null);
  const action=useAction(['/notifications']);
  function read(notice:Notice){
    action.mutate({path:'/notifications/'+notice._id+'/read',method:'PATCH'});
  }
  return <div ref={wrap} className="notification-wrap">
    <button ref={bell} className="icon-btn bell" aria-expanded={open} aria-label={count+' unread notifications'} onClick={()=>{if(popup.data)setHidden(popup.data._id);setPage(1);setOpen(!open);}}>
      <Bell key={ring} className={ring?'ringing':''} size={24}/>{count>0&&<small>{count>99?'99+':count}</small>}
    </button>
    {open&&<section className="notification-menu">
      <header><strong>Notifications</strong><Button variant="ghost" disabled={!count} onClick={()=>action.mutate({path:'/notifications/read-all',method:'PATCH'})}>Mark all read</Button></header>
      {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
      {action.error&&<Fault error={action.error}/>}
      {query.data?.items.map(item=>{
        const contents=<><strong>{item.title}</strong><span>{item.body}</span><small>{day(item.createdAt)}</small></>;
        const className='notice '+(!item.readAt?'unread':'');
        function select(){setOpen(false);if(!item.readAt)read(item);}
        return item.href&&!item.href.startsWith('/student/messages')
          ?<Link className={className} key={item._id} to={item.href} onClick={select}>{contents}</Link>
          :<button type="button" className={className} key={item._id} onClick={()=>{select();setSelected(item);}}>{contents}</button>;
      })}
      {query.data?.total===0&&<Empty title="You're all caught up"/>}
      {query.data&&<Pagination page={query.data} change={setPage}/>}
    </section>}
    {announcement&&!selected&&<aside className="panel announcement-popup" aria-label="New notification">
      <div role="status"><strong>{announcement.title}</strong><p className="notice-message">{announcement.body}</p></div>
      {action.error&&<Fault error={action.error}/>}
      <div className="actions">
        {announcement.href&&<Link className="btn secondary" to={announcement.href} onClick={()=>read(announcement)}>View details</Link>}
        <Button busy={action.isPending} onClick={()=>read(announcement)}>Dismiss</Button>
      </div>
    </aside>}
    {selected&&<Modal title={selected.title} close={()=>setSelected(null)}><p className="notice-message">{selected.body}</p></Modal>}

  </div>;
}
