import {useEffect,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {request,useAction} from '../api/client';
import {Button,Fault,Field,Loader,Status} from './ui';
import type {Row} from '../types';

export const dateLabel=(ms:number)=>new Date(ms).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})+' IST';
export function useTicketDeadline(row?:Row){
  const until=row?.status==='Closed'?Date.parse(row.closedAt??row.updatedAt)+7*86400000:0;
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    if(!until)return;
    const timer=setTimeout(()=>setNow(Date.now()),Math.max(0,until-Date.now()+10));
    return ()=>clearTimeout(timer);
  },[until]);
  return {until,canReopen:until>Math.max(now,Date.now())};
}
export function TicketTimeline({row,reopen,busy}:{row:Row;reopen?:()=>void;busy?:boolean}){
  const {until,canReopen}=useTicketDeadline(row);
  if(row.autoCloseAt)return <p className="info">If there’s no reply, this ticket will close on {dateLabel(Date.parse(row.autoCloseAt))}. A student reply cancels the timer.</p>;
  if(row.status!=='Closed')return null;
  if(row.reopenBlocked)return <p className="info">This ticket is closed and cannot be reopened by the requester. Please submit a new request if you still need help.</p>;
  return <div className="form-stack">
    <p className="info">{canReopen?'This ticket can be reopened until '+dateLabel(until)+'.':'This ticket is permanently closed. Please create a new request if you still need help.'}</p>
    {canReopen&&reopen&&<Button type="button" busy={busy} onClick={reopen}>Reopen Ticket</Button>}
  </div>;
}

export function GuestFollowUp({ticket}:{ticket:string}){
  const [id,proof]=ticket.split('.');
  const path='/contact/follow-up';
  const query=useQuery({queryKey:['guest-ticket',id,proof],queryFn:()=>request<Row>(path,'POST',{id,proof,action:'view'}),retry:false,gcTime:0,refetchInterval:30000});
  const action=useAction<Row>(['guest-ticket']);
  const [draft,setDraft]=useState('');
  function submit(kind:'reply'|'reopen'){
    action.mutate({path,body:{id,proof,action:kind,content:kind==='reply'?draft:undefined}},{onSuccess:()=>setDraft('')});
  }
  const row=query.data;
  return <div className="container content-page">
    <section className="panel form-panel form-stack">
      {query.isPending&&<Loader/>}
      {query.error&&<Fault error={query.error}/>}
      {row&&<>
        <h1>{row.subject}</h1>
        <p>{row.ticketId} · {row.status}</p>
        <TicketTimeline row={row} reopen={()=>submit('reopen')} busy={action.isPending}/>
        {!['Closed','Resolved'].includes(row.status)&&<form className="form-stack" onSubmit={e=>{e.preventDefault();submit('reply');}}>
          <Field label="Your reply"><textarea required maxLength={5000} value={draft} onChange={e=>setDraft(e.target.value)}/></Field><small>Use **bold**, *italic* or paste a link.</small>
          <Button type="submit" busy={action.isPending}>Send reply</Button>
        </form>}
        {action.error&&<Fault error={action.error}/>}
        {action.isSuccess&&<Status>{action.data.status==='Open'?'Ticket reopened.':'Reply sent.'}</Status>}
      </>}
      <a href="/contact">New support request</a>
    </section>
  </div>;
}
