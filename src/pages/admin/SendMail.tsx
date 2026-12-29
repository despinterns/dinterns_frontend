import {useRef,useState} from 'react';
import {useMutation,useQueries} from '@tanstack/react-query';
import {Send,Sparkles} from 'lucide-react';
import {api,request,useAction,useData} from '../../api/client';
import {Button,Fault,Field,Loader,PageHeading,Status} from '../../components/ui';
import MailRecipientPicker,{mailEndpoint as endpoint,type MailOptions} from './MailRecipientPicker';

type Activity={id:string;title:string;status:string;completed:boolean};
type Recipient={internships:Activity[];exams:Activity[]};
type Draft={subject:string;message:string};
type Template=Draft&{_id:string;name:string};
type Selection={email:string;activity?:{type:string;id:string}};
const templatesPath=endpoint+'/templates';

function sendRequestId(){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}

export default function SendMail(){
  const [formVersion,setFormVersion]=useState(0);
  const [addresses,setAddresses]=useState<string[]>([]),[selections,setSelections]=useState<Record<string,string>>({});
  const [related,setRelated]=useState(false);
  const [purpose,setPurpose]=useState(''),[subject,setSubject]=useState(''),[message,setMessage]=useState(''),[status,setStatus]=useState('');
  const [templateId,setTemplateId]=useState(''),[templateName,setTemplateName]=useState('');
  const options=useData<MailOptions>(endpoint+'/options');
  const templates=useData<Template[]>(templatesPath);
  const save=useAction<Template>([templatesPath]);
  const suggest=useAction<Draft>();
  const deliver=useMutation({mutationFn:async(items:Selection[])=>{
    const sorted=[...items].sort((a,b)=>a.email.localeCompare(b.email));
    for(let i=0;i<sorted.length;i+=100){
      const batch=sorted.slice(i,i+100);
      const payload={...(batch.length>1?{recipients:batch}:batch[0]),...draft};
      const key=JSON.stringify(payload);
      const requestId=retryIds.current.get(key)??sendRequestId();
      retryIds.current.set(key,requestId);
      await request(batch.length>1?endpoint+'/batch':endpoint,'POST',{...payload,requestId});
      retryIds.current.delete(key);
      if(items.length>100){
        setAddresses(sorted.slice(i+batch.length).map(item=>item.email));
        setStatus((i+batch.length)+' of '+items.length+' accepted. Only remaining recipients are selected.');
      }
    }
    return items.length;
  }});
  const retryIds=useRef(new Map<string,string>());
  const lookups=useQueries({queries:(related?addresses:[]).map(email=>({
    enabled:addresses.length<=20,queryKey:[endpoint,'activity',email],retry:false,refetchOnWindowFocus:false,
    queryFn:async({signal}:{signal:AbortSignal})=>(await api.post<{data:Recipient}>(endpoint+'/recipient',{email},{signal})).data.data,
  }))});
  const recipients:Selection[]=addresses.map(email=>{
    const [type,id]=(selections[email]??'').split(':');
    return related&&id?{email,activity:{type,id}}:{email};
  });
  const grouped=recipients.length>1;
  const context=grouped?{recipients}:recipients[0];
  const [selecting,setSelecting]=useState(false);
  const busy=selecting||suggest.isPending||deliver.isPending||save.isPending;
  const validActivity=!related||recipients.every(item=>item.activity);
  const canSend=Boolean(context&&validActivity&&options.data?.mailConfigured);
  const draft={subject:subject.trim(),message:message.trim()};
  const draftReady=Boolean(draft.subject&&draft.message);
  function clearRecipients(){
    setAddresses([]);
    setSelections({});
    setRelated(false);
  }
  function resetFeedback(){
    setStatus('');
    deliver.reset();
    suggest.reset();
  }
  function selectTemplate(id:string){
    setTemplateId(id);
    save.reset();
    const template=templates.data?.find(item=>item._id===id);
    setTemplateName(template?.name??'');
    if(template){setSubject(template.subject);setMessage(template.message);resetFeedback();}
  }
  function saveTemplate(){
    if(!draftReady||!templateName.trim())return;
    save.mutate({path:templateId?templatesPath+'/'+templateId:templatesPath,method:templateId?'PATCH':'POST',
      body:{name:templateName.trim(),...draft}},{onSuccess:template=>{
        setTemplateId(template._id);setTemplateName(template.name);
      }});
  }
  const activityOptions=(items:Activity[],type:string)=>items.map(item=><option key={item.id} value={type+':'+item.id}>
    {item.title} ({item.status})
  </option>);

  return <>
    <PageHeading title="Send Mail">Send a branded email{options.data?.sender?' from '+options.data.sender:''}.</PageHeading>
    <form key={formVersion} className="panel form-panel settings-panel form-stack" onSubmit={event=>{
      event.preventDefault();
      if(busy||!canSend||!draftReady||!context)return;
      resetFeedback();
      deliver.mutate(recipients,{onSuccess:count=>{
        clearRecipients();
        setFormVersion(version=>version+1);
        setSubject('');setMessage('');setPurpose('');setTemplateId('');setTemplateName('');save.reset();
        setStatus(count>1?'Email accepted for '+count+' recipients.':'Email accepted for '+recipients[0].email+'.');
      }});
    }}>
      <MailRecipientPicker onLoading={setSelecting} selected={addresses} options={options.data} disabled={busy}
        onClear={()=>{clearRecipients();resetFeedback();}} add={emails=>{
        setAddresses(items=>[...new Set([...items,...emails])]);
        resetFeedback();
      }} remove={email=>{
        setAddresses(items=>items.filter(item=>item!==email));
        setSelections(items=>{const next={...items};delete next[email];return next;});
        resetFeedback();
      }}/>
      {options.error&&<Fault error={options.error} retry={options.refetch}/>}
      <details className="mail-suggestion">
        <summary>Email templates</summary>
        <div className="form-stack mail-template-controls">
          {templates.error&&<Fault error={templates.error} retry={templates.refetch}/>}
          <Field label="Load template"><select value={templateId} disabled={busy||templates.isPending} onChange={event=>selectTemplate(event.target.value)}>
            <option value="">New template</option>{templates.data?.map(template=><option key={template._id} value={template._id}>{template.name}</option>)}
          </select></Field>
          <div className="actions">
            <Field label="Template name"><input value={templateName} maxLength={80} disabled={busy} onChange={event=>{setTemplateName(event.target.value);save.reset();}}/></Field>
            <Button type="button" variant="secondary" busy={save.isPending} disabled={busy||!draftReady||!templateName.trim()}
              onClick={saveTemplate}>{templateId?'Update Template':'Save as Template'}</Button>
          </div>
          {save.error&&<Fault error={save.error}/>}
          {save.isSuccess&&<Status>Template saved.</Status>}
        </div>
      </details>

      {addresses.length>0&&<fieldset className="mail-topic">
        <legend>Is this email about an internship or exam?</legend>
        <div className="actions">
          <label><input type="radio" name="related" checked={!related} disabled={busy} onChange={()=>{setRelated(false);resetFeedback();}}/> No, general email</label>
          <label><input type="radio" name="related" checked={related} disabled={busy} onChange={()=>{setRelated(true);resetFeedback();}}/> Yes</label>
        </div>
        {related&&addresses.map((email,index)=>{
          const lookup=lookups[index],recipient=lookup?.data;
          return <div key={email}>
            {lookup?.isPending&&lookup.fetchStatus==='idle'&&<Button type="button" variant="secondary" disabled={busy} onClick={()=>void lookup.refetch()}>Choose activity for {email}</Button>}
            {lookup?.isFetching&&<Loader text={'Loading activity for '+email}/>}
            {lookup?.error&&<Fault error={lookup.error} retry={lookup.refetch}/>}
            {recipient&&<Field label={'Internship or exam for '+email}>
              <select value={selections[email]??''} required disabled={busy} onChange={event=>{
                setSelections(items=>({...items,[email]:event.target.value}));resetFeedback();
              }}>
                <option value="" disabled>{recipient.internships.length||recipient.exams.length?'Select an internship or exam':'No internships or exams found'}</option>
                {recipient.internships.length>0&&<optgroup label="Internships">{activityOptions(recipient.internships,'internship')}</optgroup>}
                {recipient.exams.length>0&&<optgroup label="Exams">{activityOptions(recipient.exams,'exam')}</optgroup>}
              </select>
            </Field>}
          </div>;
        })}
      </fieldset>}
      {options.data?.aiConfigured&&<details className="mail-suggestion">
        <summary>Suggest a draft with AI</summary>
        <Field label="Email purpose"><textarea value={purpose} maxLength={1500} rows={3} disabled={busy} onChange={event=>setPurpose(event.target.value)}
          placeholder="Describe the purpose without including personal or confidential details."/></Field>
        <Button type="button" variant="secondary" busy={suggest.isPending} disabled={busy||!context||!validActivity||purpose.trim().length<3} onClick={()=>{
          resetFeedback();
          suggest.mutate({path:endpoint+'/draft',body:{...(recipients.length>100?{recipients:recipients.slice(0,100)}:context),purpose}},{onSuccess:draft=>{
            setSubject(draft.subject);setMessage(draft.message);setStatus('Draft ready. Review and edit it before sending.');
          }});
        }}><Sparkles size={16}/>Suggest Draft</Button>
        {suggest.error&&<Fault error={suggest.error}/>}
      </details>}
      <Field label="Subject"><input value={subject} required maxLength={150} disabled={busy} onChange={event=>{setSubject(event.target.value);resetFeedback();save.reset();}}/></Field>
      <Field label="Message"><textarea aria-describedby="mail-format-help" value={message} required maxLength={5000} rows={7} disabled={busy}
        onChange={event=>{setMessage(event.target.value);resetFeedback();save.reset();}} placeholder="The email adds the recipient's greeting automatically."/></Field>
      <small id="mail-format-help">Use <em>*italic*</em> or <strong>**bold**</strong>. Paste a URL or write <code>[Visit DInterns](https://dinterns.online)</code> for a clickable link.</small>
      {options.data?.mailConfigured===false&&<p className="fault">Email sending is currently unavailable.</p>}
      {deliver.error&&<Fault error={deliver.error}/>}
      {status&&<Status>{status}</Status>}
      {status&&deliver.isSuccess&&<small>The email may appear in the recipient's Promotions tab.</small>}
      <div className="actions"><Button type="submit" busy={deliver.isPending} disabled={busy||!canSend||!draftReady}>
        <Send size={16}/>{grouped?'Send to '+addresses.length+' recipients':'Send Email'}
      </Button></div>
    </form>
  </>;
}
