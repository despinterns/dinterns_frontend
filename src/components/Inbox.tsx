import {TicketTimeline,useTicketDeadline} from './TicketTimeline';
import {useEffect,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Link,useSearchParams} from 'react-router-dom';
import {MessageSquare,Send} from 'lucide-react';
import {api,useAccount,useAction,useData} from '../api/client';
import {Badge,Button,Empty,Fault,Field,formData,Loader,Modal,PageHeading,Pagination,value} from './ui';
import {day,type Page,type Row} from '../types';
import MailRecipientPicker,{type MailOptions,type NoticeRecipient} from '../pages/admin/MailRecipientPicker';
export const supportCategories=['Account & Login','Internship Application','Offer Letter','Task Download','Task Submission','Submission Review','Certificate','Payment','Profile Correction','Technical Issue','Other'];
export const ticketStatuses=['Open','In Progress','Awaiting Student Reply','Resolved','Closed'];
type MessagePart={text:string;bold?:boolean;italic?:boolean;code?:boolean;href?:string};
function SupportMessage({parts,content}:{parts?:MessagePart[];content:string}){
  return <p>{parts?.length?parts.map(({text,bold,italic,code,href},index)=>{
    let body=<>{text}</>;
    if(code)body=<code>{body}</code>;
    if(italic)body=<em>{body}</em>;
    if(bold)body=<strong>{body}</strong>;
    return href&&/^(https?:\/\/|mailto:)/i.test(href)
      ?<a key={index} href={href} title={href} target="_blank" rel="noopener noreferrer">{body}</a>
      :<span key={index}>{body}</span>;
  }):content}</p>;
}
export function Chat({id,replyPath,closed=false,staff=false,allowLock=false}:{allowLock?:boolean;id:string;replyPath:string;closed?:boolean;staff?:boolean}){
  const [mode,setMode]=useState('timer');
  const [days,setDays]=useState('3');
  const [sender,setSender]=useState<'support'|'info'>('support');
  const [page,setPage]=useState(1),[draft,setDraft]=useState('');
  const path='/conversations/'+id;
  const messages=useData<Page&{conversation:Row}>(path+'/messages?page='+page,true,12000);
  const action=useAction([path,'/conversations?','/support/tickets','/admin/support/tickets']);
  const read=useAction(['/conversations?']);
  const last=messages.data?.items.at(-1)?._id;
  useEffect(()=>{if(last&&page===1)read.mutate({path:path+'/read',method:'PATCH'});},[last,page,path]);
  return <div className="chat"><header><MessageSquare size={18}/><h3>{messages.data?.conversation.subject||'Conversation'}</h3></header>
    <div className="chat-messages">{messages.isPending&&<Loader/>}{messages.error&&<Fault error={messages.error} retry={messages.refetch}/>}
    {messages.data?.items.map(item=><div key={item._id} className={'bubble '+(item.senderRole===(staff?'admin':'student')?'mine':'')}><SupportMessage parts={item.parts} content={item.content}/><small>{item.senderRole==='admin'?'DInterns team':'Student'} · {day(item.createdAt)} · {new Date(item.createdAt).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})}</small></div>)}</div>
    {messages.data&&<Pagination page={messages.data} change={setPage}/>}
    {closed?<p className="info">Replies are closed for this ticket.</p>:<form className="form-stack chat-form" onSubmit={event=>{
      event.preventDefault();action.mutate({path:replyPath,body:{content:draft,...(staff?{sender,closeDays:mode==='timer'?Number(days):undefined,closeNow:mode==='close'||mode==='locked',reopenBlocked:mode==='locked'?true:undefined}:{})}},{onSuccess:()=>{setDraft('');setPage(1);setMode('timer');}});
    }}>{staff&&<Field label="Email sender"><select value={sender} onChange={event=>setSender(event.target.value==='info'?'info':'support')}>
        <option value="support">Default support sender</option><option value="info">Alternate ticket sender</option>
      </select></Field>}
      {staff&&<>
        <div className="form-grid">
          <Field label="After sending"><select value={mode} onChange={e=>setMode(e.target.value)}>
            <option value="timer">Close if there’s no reply</option>
            <option value="manual">Keep open without a timer</option>
            <option value="close">Close immediately</option>
            {allowLock&&<option value="locked">Close without reopen</option>}
          </select></Field>
          {mode==='timer'&&<Field label="Days to wait (1–30)"><input type="number" min={1} max={30} required value={days} onChange={e=>setDays(e.target.value)}/></Field>}
        </div>
        {mode==='locked'&&<small>The requester will need to create a new ticket for further help.</small>}
        {mode==='timer'&&<small>The email will include the deadline. A student reply stops the timer.</small>}
      </>}
      <Field label="Reply"><textarea required maxLength={5000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a message…"/></Field><small>Use **bold**, *italic* or [link text](https://example.com). Pasted URLs are clickable.</small>{action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}><Send size={17}/>{staff&&mode==='locked'?'Send & Close Without Reopen':staff&&mode==='close'?'Send & Close Ticket':'Send Message'}</Button></form>}
  </div>;
}
export function SendNotifications(){
  const [sent,setSent]=useState('');
  return <><PageHeading title="Send Notifications">Send an in-app popup to selected users or everyone.</PageHeading>
    <section className="panel form-panel settings-panel">
      <NotificationForm onSent={setSent}/>
      {sent&&<p className="success" role="status">{sent}</p>}
    </section>
  </>;
}

export function MessageComposer({userId,enrollmentId,clarification=false,close}:{userId:string;enrollmentId?:string;clarification?:boolean;close:()=>void}){
  return <Modal title={clarification?'Request Clarification':'Send Notification'} close={close}>
    <NotificationForm userId={userId} enrollmentId={enrollmentId} clarification={clarification} onSent={()=>close()}/>
  </Modal>;
}

function NotificationForm({userId,enrollmentId,clarification,onSent}:{userId?:string;enrollmentId?:string;clarification?:boolean;onSent:(message:string)=>void}){
  const action=useAction<{recipients?:number}>(['/notifications']);
  const [broadcast,setBroadcast]=useState(false);
  const [selected,setSelected]=useState<NoticeRecipient[]>([]);
  const [selecting,setSelecting]=useState(false);
  const options=useData<Pick<MailOptions,'domains'|'progress'>>('/admin/notification-recipients/options',!userId&&!broadcast);
  const targeted=!broadcast&&!userId;
  const blocked=selecting||action.isPending||(targeted&&(!selected.length||selected.length>10000));
  return <form className="form-stack" onSubmit={event=>{
    const form=event.currentTarget;
    const data=formData(event),title=value(data,'subject').trim()||'Message from DInterns',content=value(data,'content');
    if(blocked)return;
    if(broadcast&&!window.confirm('Send this notification to every active account?'))return;
    action.mutate(userId
      ?{path:'/admin/messages',body:{userId,enrollmentId,clarification,subject:title,content}}
      :broadcast?{path:'/admin/announcements',body:{title,body:content}}
      :{path:'/admin/notification-recipients/send',body:{title,body:content,userIds:selected.map(row=>row._id)}},
      {onSuccess:result=>{
        form.reset();setSelected([]);setBroadcast(false);
        onSent(result.recipients===undefined?'Notification sent.':'Notification sent to '+result.recipients+(result.recipients===1?' user.':' users.'));
      }});
  }}>
    {!userId&&<Field label="Audience"><select disabled={selecting||action.isPending} value={broadcast?'all':'selected'}
      onChange={event=>{setBroadcast(event.target.value==='all');onSent('');action.reset();}}>
      <option value="selected">Selected users</option><option value="all">Everyone</option>
    </select></Field>}
    {targeted&&<>
      {options.error&&<Fault error={options.error} retry={options.refetch}/>}
      <MailRecipientPicker notification options={options.data} selected={selected.map(row=>row.email)}
        disabled={action.isPending} onLoading={setSelecting}
        add={rows=>{onSent('');setSelected(current=>Array.from(new Map([...current,...rows].map(row=>[row._id,row])).values()));}}
        remove={email=>setSelected(current=>current.filter(row=>row.email!==email))}/>
      {selected.length>0&&<div><Button type="button" variant="ghost" disabled={selecting||action.isPending} onClick={()=>setSelected([])}>Clear selection</Button></div>}
      {selected.length>10000&&<p role="alert">Select up to 10,000 users at a time.</p>}
    </>}
    {broadcast&&<p className="info">Everyone includes all active students, coordinators, employees and admins.</p>}
    <Field label="Title (optional)"><input name="subject" maxLength={150}/></Field>
    <Field label="Message"><textarea name="content" required maxLength={4000}/></Field>
    {action.error&&<Fault error={action.error}/>}
    <Button type="submit" busy={action.isPending} disabled={blocked}>Send Notification</Button>
  </form>;
}
function ScreenshotPreview({path,label}:{path:string;label:string}){
  const query=useQuery({queryKey:[path],queryFn:async({signal})=>(await api.get<Blob>(path,{signal,responseType:'blob'})).data});
  const [url,setUrl]=useState('');
  useEffect(()=>{
    if(!query.data)return;
    const src=URL.createObjectURL(query.data);
    setUrl(src);
    return ()=>URL.revokeObjectURL(src);
  },[query.data]);
  if(query.isPending)return <Loader text="Loading screenshot..."/>;
  if(query.error)return <Fault error={query.error} retry={query.refetch}/>;
  return url?<a href={url} target="_blank" rel="noreferrer"><img className="support-screenshot-preview" src={url} alt={label}/></a>:null;
}
function TicketScreenshot({path,label,canDelete}:{path:string;label:string;canDelete:boolean}){
  const [view,setView]=useState(false),[confirm,setConfirm]=useState(false);
  const remove=useAction(['/admin/support/tickets']);
  return <li className="form-stack">
    <div className="actions"><strong>{label}</strong>
      <Button type="button" variant="secondary" onClick={()=>setView(value=>!value)} disabled={remove.isPending}>{view?'Hide screenshot':'View screenshot'}</Button>
      {canDelete&&!confirm&&<Button type="button" variant="ghost" onClick={()=>setConfirm(true)}>Delete screenshot</Button>}
    </div>
    {confirm&&<div className="actions"><span>Permanently delete this screenshot?</span>
      <Button type="button" variant="danger" busy={remove.isPending} onClick={()=>remove.mutate({path,method:'DELETE'},{onSuccess:()=>{setView(false);setConfirm(false);}})}>Delete</Button>
      <Button type="button" variant="ghost" disabled={remove.isPending} onClick={()=>{setConfirm(false);remove.reset();}}>Cancel</Button>
    </div>}
    {remove.error&&<Fault error={remove.error}/>}
    {view&&<ScreenshotPreview path={path} label={label}/>}
  </li>;
}

export function TicketView({id,admin=false,close}:{id:string;admin?:boolean;close:()=>void}){
  const path=(admin?'/admin':'')+'/support/tickets/'+id;
  const q=useData<Row>(path,true,15000),action=useAction(['/admin/support/tickets','/support/tickets']);
  const account=useAccount();
  const row=q.data;
  const {canReopen}=useTicketDeadline(row);
  const allowLock=admin&&account.data?.role==='admin';
  const locked=allowLock&&row?.reopenBlocked;
  const canChangeStatus=row?.status!=='Closed'||(canReopen&&(!row.reopenBlocked||allowLock));
  return <Modal title={row?.subject??'Support request'} close={close}>
    {q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}
    {row&&<><div className="actions"><Badge>{row.status}</Badge><span>{row.ticketId} · {row.category}</span></div>
      <TicketTimeline row={row} busy={action.isPending} reopen={admin?undefined:()=>action.mutate({path:path+'/reopen'})}/>
      {!admin&&action.error&&<Fault error={action.error}/>}
      {admin&&<><dl className="details">{[['Name',row.studentName],[row.userId?'Registered email':'Contact email',row.email],['Phone number',row.phone],['Internship ID',row.studentInternshipId],['Internship progress',row.related?.internshipStatus],['Payment status',row.related?.certificatePaymentStatus]].filter(([,val])=>val).map(([label,val])=><div key={label}><dt>{label}</dt><dd>{val}</dd></div>)}</dl>
      <form className="form-stack" onSubmit={event=>{
        const form=formData(event),status=value(form,'status');
        action.mutate({path:path+'/status',method:'PATCH',body:{
          status:status==='locked'?'Closed':status,
          reopenBlocked:status==='locked'?true:undefined,
          priority:value(form,'priority')
        }});
      }}>
        <div className="form-grid">
          <Field label="Status">
            <select key={row.status+Boolean(locked)} name="status" defaultValue={locked?'locked':row.status}>
              {ticketStatuses.filter(s=>s==='Closed'?!locked:canChangeStatus).map(status=><option key={status}>{status}</option>)}
              {allowLock&&<option value="locked">Close without reopen</option>}
            </select>
          </Field>
          <Field label="Priority"><select name="priority" defaultValue={row.priority}>{['Low','Normal','High','Urgent'].map(priority=><option key={priority}>{priority}</option>)}</select></Field></div>
        {action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Update Ticket</Button></form></>}
      {admin&&row.screenshots?.length>0&&<section className="form-stack" aria-label="Attached screenshots">
        <h3>Screenshots</h3>
        <ul className="ticket-screenshots">{(row.screenshots as {_id:string}[]).map((image,index)=>
          <TicketScreenshot key={image._id} path={path+'/screenshots/'+image._id} label={'Screenshot '+(index+1)}
            canDelete={account.data?.role==='admin'}/>)}</ul>
      </section>}
      {row.conversationId&&<Chat allowLock={allowLock} staff={admin} id={row.conversationId} replyPath={path+'/reply'} closed={['Closed','Resolved'].includes(row.status)}/>}</>}
  </Modal>;
}
function RequestCard({item,open}:{item:Row;open:()=>void}){
  const action=useAction(['/support/tickets']);
  return <article className="panel document-card">
    <Badge>{item.status}</Badge><h2>{item.subject}</h2><p>{item.ticketId} · {item.category}</p>
    <TicketTimeline row={item} busy={action.isPending} reopen={()=>action.mutate({path:'/support/tickets/'+item._id+'/reopen'},{onSuccess:open})}/>
    {action.error&&<Fault error={action.error}/>}
    <Button variant="secondary" onClick={open}>View Request</Button>
  </article>;
}
export function StudentSupport(){
  const [params,setParams]=useSearchParams(),[page,setPage]=useState(1);
  const id=params.get('record'),create=params.get('new')==='1',enrollment=params.get('enrollment')??'';
  const account=useAccount(),query=useData<Page>('/support/tickets?page='+page,true,30000),enrollments=useData<Page>('/student/enrollments?page=1',create),related=useData<Row>('/student/enrollments/'+enrollment,create&&Boolean(enrollment));
  const action=useAction<Row>(['/support/tickets']);
  function close(){action.reset();setParams({});}
  return <><PageHeading title="Help & Support">Track your requests and replies from the DInterns team.</PageHeading>
    <div className="actions inbox-actions"><Button onClick={()=>setParams({new:'1'})}>Raise a Support Request</Button><Link to="/contact#faq" className="btn secondary">Read FAQs</Link></div>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data?.total===0&&<Empty title="No support requests yet"/>}
    {query.data&&<><div className="card-grid">{query.data.items.map(item=><RequestCard key={item._id} item={item} open={()=>setParams({record:item._id})}/>)}</div><Pagination page={query.data} change={setPage}/></>}
    {id&&<TicketView id={id} close={close}/>}
    {create&&<Modal title="Raise a Support Request" close={close}><form className="form-stack" onSubmit={event=>{
      const form=formData(event);action.mutate({path:'/support/tickets',body:{enrollmentId:value(form,'enrollment')||undefined,category:value(form,'category'),subject:value(form,'subject'),description:value(form,'description')}},{onSuccess:row=>setParams({record:row._id})});
    }}><div className="form-grid"><Field label="Student name"><input value={account.data?.fullName??''} readOnly/></Field><Field label="Registered email"><input value={account.data?.email??''} readOnly/></Field></div>
      <Field label="Related internship and student ID (optional)"><select name="enrollment" defaultValue={enrollment}><option value="">No related internship</option>{enrollment&&!enrollments.data?.items.some(item=>item._id===enrollment)&&<option value={enrollment}>{related.data?.studentInternshipId??'Selected internship'}</option>}{enrollments.data?.items.map(item=><option key={item._id} value={item._id}>{item.domainName} · {item.studentInternshipId}</option>)}</select></Field>
      <Field label="Problem category"><select name="category" required defaultValue=""><option value="" disabled>Select a category</option>{supportCategories.map(category=><option key={category}>{category}</option>)}</select></Field>
      <Field label="Subject"><input name="subject" minLength={4} maxLength={150} required/></Field><Field label="Detailed description"><textarea name="description" minLength={10} maxLength={5000} required/></Field><small>Use **bold**, *italic* or paste a link.</small>
      {action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Submit Request</Button></form></Modal>}
  </>;
}
