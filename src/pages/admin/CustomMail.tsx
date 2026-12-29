import {useRef,useState} from 'react';
import {Send} from 'lucide-react';
import {useAction,useData} from '../../api/client';
import {Button,Fault,Field,Loader,PageHeading,toast} from '../../components/ui';

const path='/custom-mail';
export default function CustomMail(){
  const query=useData<{addresses:string[];configured:boolean}>(path,true,30000);
  const action=useAction();
  const [selected,setSelected]=useState('');
  const attempt=useRef<{draft:string;requestId:string}|null>(null);
  const data=query.data;
  const from=selected||data?.addresses[0]||'';
  return <>
    <PageHeading title="Custom Mail">Send an email from a company address assigned to you.</PageHeading>
    {query.isPending&&<Loader/>}
    {query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {data&&(!data.addresses.length?<div className="panel form-panel">Ask the payout manager to assign you a company address in Webmail Management.</div>:
      <form className="panel form-panel form-stack" onSubmit={event=>{
        event.preventDefault();
        const form=event.currentTarget;
        const fields=new FormData(form);
        const message={from,to:fields.get('to'),subject:fields.get('subject'),message:fields.get('message')};
        const draft=JSON.stringify(message);
        if(attempt.current?.draft!==draft)attempt.current={draft,requestId:crypto.randomUUID()};
        action.mutate({path,body:{...message,requestId:attempt.current.requestId}},{onSuccess:()=>{
          form.reset();setSelected('');attempt.current=null;toast('Email sent.');
        },onError:()=>void query.refetch()});
      }}>
        <Field label="From"><select required disabled={action.isPending} value={data.addresses.includes(from)?from:''} onChange={e=>setSelected(e.target.value)}>
          <option value="" disabled>Choose an assigned address</option>
          {data.addresses.map(address=><option key={address}>{address}</option>)}
        </select></Field>
        <Field label="To"><input type="email" name="to" autoComplete="off" required maxLength={254} readOnly={action.isPending} placeholder="Recipient email address"/></Field>
        <Field label="Subject"><input name="subject" required maxLength={150} readOnly={action.isPending}/></Field>
        <Field label="Message"><textarea name="message" required rows={10} maxLength={5000} readOnly={action.isPending}/></Field>
        <small>Use *italic*, **bold** and links such as https://example.com. Replies go to the sender address if receiving is set up.</small>
        {!data.configured&&<p className="info">Configure a provider for Custom Mail in Settings.</p>}
        {action.error&&<Fault error={action.error}/>}
        <div className="actions"><Button type="submit" busy={action.isPending} disabled={!data.configured||!data.addresses.includes(from)}><Send size={17}/>Send email</Button></div>
      </form>)}
  </>;
}
