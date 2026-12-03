import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useAction,useData} from '../../api/client';
import {Button,Fault,Field,Loader,Modal,PageHeading,Status} from '../../components/ui';

const endpoint='/admin/broadcast';
type Draft={subject:string;mode:'text'|'html';body:string};
type Audience={configured:boolean;sender:string;count:number;ineligible:number};
type Review={draft:Draft;count:number;requestId:string;html:string};
const previewPolicy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src https://dinterns.online https://res.cloudinary.com data:; base-uri \'none\'; form-action \'none\'">';

export default function Broadcast(){
  const audience=useData<Audience>(endpoint);
  const preview=useAction<{html:string}>();
  const send=useAction<{broadcastId:string}>();
  const [subject,setSubject]=useState('');
  const [mode,setMode]=useState<Draft['mode']>('text');
  const [message,setMessage]=useState('');
  const [html,setHtml]=useState('');
  const [review,setReview]=useState<Review|null>(null);
  const draftIds=useRef(new Map<string,string>());
  const data=audience.data;
  const body=mode==='text'?message:html;

  return <>
    <PageHeading title="Broadcast">Send announcements and promotional emails from DInterns to subscribed users.</PageHeading>
    {audience.isPending&&<Loader/>}
    {audience.error&&<Fault error={audience.error} retry={audience.refetch}/>}
    {data&&<section className="panel form-panel form-stack">
      {data.configured?<div className="actions">
        <strong>{data.count} eligible subscribers</strong>
        <Button variant="secondary" onClick={()=>void audience.refetch()} disabled={audience.isFetching}>Refresh audience</Button>
      </div>:<p className="info">Set RESEND_BROADCAST_API_KEY and RESEND_BROADCAST_SEGMENT_ID on the backend to enable sending.</p>}
      {data.configured&&data.count===0&&<p>Verified users appear here after they subscribe in <Link to="/email-preferences">Email Preferences</Link>.</p>}
      {data.ineligible>0&&<p className="info">{data.ineligible} contacts in this Resend segment have no active verified DInterns account. Remove those contacts from the segment to enable sending.</p>}
      <form className="form-stack" onSubmit={event=>{
        event.preventDefault();
        send.reset();
        const draft={subject:subject.trim(),mode,body:body.trim()};
        const count=data.count;
        preview.mutate({path:endpoint+'/preview',body:draft},{
          onSuccess:result=>{
            const key=JSON.stringify(draft);
            const requestId=draftIds.current.get(key)??crypto.randomUUID();
            draftIds.current.set(key,requestId);
            setReview({draft,count,requestId,html:result.html});
          },
        });
      }}>
        <p>From {data.sender}</p>
        <Field label="Subject"><input required maxLength={150} value={subject} onChange={event=>setSubject(event.target.value)}/></Field>
        <fieldset className="actions">
          <legend>Compose as</legend>
          <label className="checkbox"><input type="radio" name="broadcast-mode" checked={mode==='text'} onChange={()=>setMode('text')}/>Normal message</label>
          <label className="checkbox"><input type="radio" name="broadcast-mode" checked={mode==='html'} onChange={()=>setMode('html')}/>Custom HTML</label>
        </fieldset>
        {mode==='text'?<Field label="Message"><textarea required rows={10} maxLength={12000} value={message} onChange={event=>setMessage(event.target.value)}/></Field>:
          <Field label="HTML code"><textarea required rows={12} maxLength={12000} spellCheck={false} placeholder="<h1>Programme announcement</h1>" value={html} onChange={event=>setHtml(event.target.value)}/></Field>}
        <small>An unsubscribe link is added automatically.</small>
        {preview.error&&<Fault error={preview.error}/>}
        <div><Button type="submit" busy={preview.isPending} disabled={!subject.trim()||!body.trim()}>Preview Broadcast</Button></div>
      </form>
    </section>}
    {send.data&&<Status>Broadcast accepted by Resend. Reference {send.data.broadcastId}.</Status>}
    {review&&<Modal title="Review Broadcast" close={()=>{if(!send.isPending)setReview(null);}}>
      <div className="form-stack">
        <strong>{review.draft.subject}</strong>
        <p>{review.count} eligible subscribers</p>
        <iframe className="broadcast-preview" title="Email preview" sandbox="" referrerPolicy="no-referrer"
          srcDoc={previewPolicy+review.html.replaceAll('{{{RESEND_UNSUBSCRIBE_URL}}}','#unsubscribe')}/>
        {send.error&&<Fault error={send.error}/>}
        <div className="actions">
          <Button busy={send.isPending} disabled={!data?.configured||Boolean(data.ineligible)||!review.count||audience.isFetching}
            onClick={()=>send.mutate({path:endpoint,body:{...review.draft,expectedCount:review.count,requestId:review.requestId}},{
              onSuccess:()=>{
                draftIds.current.delete(JSON.stringify(review.draft));
                setReview(null);setSubject('');setMessage('');setHtml('');
              },
            })}>Send Broadcast</Button>
          <Button variant="secondary" disabled={send.isPending} onClick={()=>setReview(null)}>Back to draft</Button>
        </div>
      </div>
    </Modal>}
  </>;
}
