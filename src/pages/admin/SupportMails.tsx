import {useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowLeft,Inbox,Mail,Paperclip,RefreshCw,Search,Send,Star,Trash2} from 'lucide-react';
import {request,useAccount,useAction,useData} from '../../api/client';
import {Badge,Button,Empty,Fault,Field,Loader,Modal,PageHeading,Pagination,toast,useDebounced} from '../../components/ui';
import type {Page} from '../../types';

type Thread={starred?:boolean;_id:string;mailbox:string;contact:string;displayFrom:string;subject:string;preview:string;unread:boolean;lastAt:string;lastIncomingId:string};
type Message={_id:string;direction:'incoming'|'outgoing';from:string;to:string[];subject:string;body:string;sentAt:string;
  attachments:{id:string;filename?:string;size?:number}[];deliveryStatus?:'pending'|'sent'|'failed'};
type ThreadPage=Page<Message>&{thread:Thread};
type InboxPage=Page<Thread>&{retentionDays:number;inboundKeyConfigured:boolean;receivingConfigured:boolean;sendingConfigured:boolean};
const base='/admin/support-mails';
const timestamp=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
const formatTime=(value:string)=>timestamp.format(new Date(value));
const label=(status:Message['deliveryStatus'])=>status==='sent'?'Sent':status==='failed'?'Failed to send':'Queued';

function MailMessage({message}:{message:Message}){
  const [loading,setLoading]=useState(''),[error,setError]=useState<unknown>(null);
  async function attachment(id:string){
    setLoading(id);setError(null);
    try{
      const {url}=await request<{url:string}>(base+'/messages/'+message._id+'/attachments/'+id,'GET');
      const link=document.createElement('a');
      link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.click();
    }catch(error){setError(error);}
    finally{setLoading('');}
  }
  return <article className="mail-message">
    <header><div><strong>{message.from}</strong><span>To {message.to.join(', ')}</span></div>
      <div><time dateTime={message.sentAt}>{formatTime(message.sentAt)}</time>{message.direction==='outgoing'&&<Badge kind={message.deliveryStatus??'pending'}>{label(message.deliveryStatus)}</Badge>}</div>
    </header>
    <div className="mail-body">{message.body||'This email has no readable message text.'}</div>
    {!!message.attachments?.length&&<div className="actions mail-attachments">{message.attachments.map(file=><Button key={file.id} variant="secondary" busy={loading===file.id}
      onClick={()=>void attachment(file.id)}><Paperclip size={15}/>{file.filename||'Attachment'}</Button>)}</div>}
    {error!=null&&<Fault error={error}/>}
  </article>;
}
function MailReader({id,canSend,close}:{id:string;canSend:boolean;close:()=>void}){
  const [page,setPage]=useState(1),[draft,setDraft]=useState('');
  const detail=useData<ThreadPage>(base+'/'+id+'?page='+page,true,10000);
  const mark=useAction([base]);
  const reply=useAction([base]);
  const readMessage=useRef<string>(undefined);
  const thread=detail.data?.thread;
  useEffect(()=>{
    if(!thread?.unread||!thread.lastIncomingId||readMessage.current===thread.lastIncomingId)return;
    readMessage.current=thread.lastIncomingId;
    mark.mutate({path:base+'/'+id+'/read',method:'PATCH',body:{messageId:thread.lastIncomingId}},
      {onError:()=>{readMessage.current=undefined;}});
  },[id,thread?.unread,thread?.lastIncomingId]);
  function sendReply(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    reply.mutate({path:base+'/'+id+'/reply',body:{body:draft}},{onSuccess:()=>{setDraft('');setPage(1);}});
  }
  return <section className="mail-reader" aria-label="Email thread">
    <Button type="button" variant="ghost" className="mail-back" onClick={close}><ArrowLeft size={17}/>Back to inbox</Button>
    {detail.isPending&&<Loader/>}{detail.error&&<Fault error={detail.error} retry={detail.refetch}/>}
    {detail.data&&thread&&<>
      <div className="mail-reader-title"><h2>{thread.subject}</h2><p>{thread.mailbox}</p></div>
      <div className="mail-thread">{detail.data.items.map(message=><MailMessage key={message._id} message={message}/>)}</div>
      <Pagination page={detail.data} change={setPage}/>
      <form className="form-stack mail-composer" onSubmit={sendReply}>
        <p>To {thread.contact}</p>
        <Field label="Reply"><textarea value={draft} onChange={event=>setDraft(event.target.value)}
          maxLength={10000} rows={4} placeholder="Write your reply…" required disabled={!canSend}/></Field>
        {reply.error&&<Fault error={reply.error}/>}
        <Button type="submit" busy={reply.isPending} disabled={!canSend||!draft.trim()}><Send size={17}/>Send Reply</Button>
      </form>
    </>}
  </section>;
}
export default function SupportMails(){
  const domain=useData<{mailDomain:string}>('/settings/public').data?.mailDomain??'dinterns.online';
  const [page,setPage]=useState(1),[search,setSearch]=useState(''),[mailbox,setMailbox]=useState(''),[unread,setUnread]=useState(false);
  const [selected,setSelected]=useState('');
  const admin=useAccount().data?.role==='admin';
  const [starred,setStarred]=useState(false);
  const [checked,setChecked]=useState<Thread[]>([]),[confirm,setConfirm]=useState<Thread[]>([]);
  const star=useAction([base]),deletion=useAction([base]);
  const importer=useAction<{imported:number;next?:string}>([base]);
  const term=useDebounced(search.trim());
  const params=new URLSearchParams({page:String(page),q:term});
  if(mailbox)params.set('mailbox',mailbox);
  if(unread)params.set('unread','1');
  if(starred)params.set('starred','1');
  const list=useData<InboxPage>(base+'?'+params,true,15000);
  useEffect(()=>setChecked([]),[page,term,mailbox,unread,starred]);
  const eligible=list.data?.items.filter(t=>!t.starred)??[];
  const chosen=checked.filter(t=>eligible.some(row=>row._id===t._id&&row.lastAt===t.lastAt));
  useEffect(()=>{
    if(list.data&&page>1&&!list.data.items.length)setPage(Math.max(1,Math.ceil(list.data.total/list.data.limit)));
  },[list.data,page]);
  function remove(){
    deletion.mutate({path:base,method:'DELETE',body:{threads:confirm.map(t=>({id:t._id,lastAt:t.lastAt}))}},{
      onSuccess:()=>{
        if(confirm.some(t=>t._id===selected))setSelected('');
        setChecked([]);setConfirm([]);
        toast(confirm.length===1?'Conversation deleted.':confirm.length+' conversations deleted.');
      },
    });
  }
  function sync(after?:string){
    importer.mutate({path:base+'/import',body:{after}},{onSuccess:result=>toast(result.imported?result.imported+' emails imported.':'No new emails in this batch.')});
  }
  return <>
    <PageHeading title="Support Mails">Read and reply to emails sent to contact@{domain} or support@{domain}.</PageHeading>
    {list.data&&<p className="info mail-setup">Unstarred conversations are deleted after {list.data.retentionDays} days without a new message. Star a conversation to keep it.</p>}
    {confirm.length>0&&<Modal title={confirm.length===1?'Delete conversation?':'Delete '+confirm.length+' conversations?'} locked={deletion.isPending} close={()=>setConfirm([])}>
      <div className="form-stack">
        {confirm.length===1&&<strong style={{overflowWrap:'anywhere'}}>{confirm[0].subject}</strong>}
        <p>This permanently removes the selected messages and replies from DInterns. You cannot undo this.</p>
        {deletion.error&&<Fault error={deletion.error}/>}
        <div className="actions"><Button variant="secondary" disabled={deletion.isPending} onClick={()=>setConfirm([])}>Cancel</Button>
          <Button variant="danger" busy={deletion.isPending} onClick={remove}>Delete permanently</Button></div>
      </div>
    </Modal>}
    {list.data&&!list.data.receivingConfigured&&<p className="info mail-setup">Connect Resend receiving to sync incoming email.</p>}
    <div className={'panel mail-inbox'+(selected?' has-selection':'')}>
      <section className="mail-list-pane" aria-label="Inbox">
        <div className="mail-toolbar">
          <label className="search-field" aria-label="Search email"><Search size={17}/><input aria-label="Search email" placeholder="Search sender or subject"
            value={search} maxLength={100} onChange={event=>{setSearch(event.target.value);setPage(1);}}/></label>
          <Button type="button" variant="ghost" aria-label="Refresh inbox" onClick={()=>void list.refetch()}><RefreshCw size={18}/></Button>
        </div>
        <div className="mail-filters">
          <select value={mailbox} aria-label="Mailbox" onChange={event=>{setMailbox(event.target.value);setPage(1);}}>
            <option value="">All addresses</option><option value={'contact@'+domain}>contact@{domain}</option><option value={'support@'+domain}>support@{domain}</option>
          </select>
          <label className="checkbox"><input type="checkbox" checked={unread} onChange={event=>{setUnread(event.target.checked);setPage(1);}}/>Unread</label>
        </div>
        <div className="mail-toolbar mail-selection">
          <label className="checkbox"><input type="checkbox" checked={starred} onChange={e=>{setStarred(e.target.checked);setPage(1);}}/>Starred</label>
          {admin&&eligible.length>0&&<label className="checkbox"><input type="checkbox" checked={chosen.length===eligible.length}
            onChange={e=>setChecked(e.target.checked?eligible:[])}/>Select page</label>}
          {admin&&chosen.length>0&&<Button variant="danger" onClick={()=>{deletion.reset();setConfirm(chosen);}}><Trash2 size={15}/>Delete ({chosen.length})</Button>}
        </div>
        {star.error&&<Fault error={star.error}/>}
        {list.data?.inboundKeyConfigured&&<div className="actions mail-toolbar">
          <Button type="button" variant="secondary" busy={importer.isPending} onClick={()=>sync()}>Import Recent</Button>
          {importer.data?.next&&<Button type="button" variant="ghost" disabled={importer.isPending} onClick={()=>sync(importer.data?.next)}>Import Older</Button>}
        </div>}
        {importer.error&&<Fault error={importer.error}/>}
        {list.isPending&&<Loader/>}{list.error&&<Fault error={list.error} retry={list.refetch}/>}
        {list.data&&<>
          {!list.data.total&&<Empty title="No emails found"/>}
          <ul className="mail-list">{list.data.items.map(thread=><li className="mail-row" key={thread._id}>
            <div className="mail-row-tools">
              {admin&&<input type="checkbox" aria-label={'Select '+thread.subject} disabled={thread.starred} checked={chosen.some(t=>t._id===thread._id)}
                onChange={e=>setChecked(e.target.checked?[...chosen,thread]:chosen.filter(t=>t._id!==thread._id))}/>}
              <button type="button" aria-label={(thread.starred?'Unstar ':'Star ')+thread.subject} aria-pressed={!!thread.starred} disabled={star.isPending}
                onClick={()=>star.mutate({path:base+'/'+thread._id+'/star',method:'PATCH',body:{starred:!thread.starred}})}>
                <Star size={17} fill={thread.starred?'currentColor':'none'}/></button>
              {admin&&!thread.starred&&<button type="button" aria-label={'Delete '+thread.subject} onClick={()=>{deletion.reset();setConfirm([thread]);}}><Trash2 size={16}/></button>}
            </div>
            <button type="button"
            className={thread.unread?'unread':''} aria-current={selected===thread._id} onClick={()=>setSelected(thread._id)}>
            <span className="mail-list-from">{thread.unread&&<Mail size={15} aria-label="Unread"/>}<strong>{thread.displayFrom}</strong></span>
            <span className="mail-list-subject">{thread.subject}</span>
            {thread.preview&&<span className="mail-preview">{thread.preview}</span>}
            <time dateTime={thread.lastAt}>{formatTime(thread.lastAt)}</time>
          </button></li>)}</ul>
          <Pagination page={list.data} change={setPage}/>
        </>}
      </section>
      {selected?<MailReader key={selected} id={selected} canSend={Boolean(list.data?.sendingConfigured)} close={()=>setSelected('')}/>:
        <section className="mail-reader mail-reader-empty"><Inbox size={28}/><p>Select an email to read it.</p></section>}
    </div>
  </>;
}
