import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {Activity,ShieldCheck,Wrench,RefreshCw} from 'lucide-react';
import {useAction,useData,request} from '../../api/client';
import {Button,Field,Fault,Loader,Modal,PageHeading,toast} from '../../components/ui';

const base='/admin/operations';
const features={site:'Entire website',internships:'Internships',labs:'Virtual Labs',exams:'Skill exams',portfolio:'Portfolios',coordinators:'College coordinators',contact:'Contact & support',verification:'Certificate verification',payments:'New payments'};
type Stats={checked:string;services:{name:string;info:string;status:string}[]};

export function Health(){
  const query=useData<Stats>(base+'/health');
  return <><PageHeading title="System health">Online means a live check succeeded. Configured means the required settings are present.</PageHeading>
    <div className="actions"><Button busy={query.isFetching} onClick={()=>query.refetch()}><RefreshCw size={16}/> Refresh checks</Button>
    {query.data&&<small>Checked {new Date(query.data.checked).toLocaleString('en-IN')}</small>}</div>
    {query.error&&<Fault error={query.error}/>}
    <div className="card-grid" style={{marginTop:20}}>{query.data?.services.map(s=><article key={s.name} className="panel form-panel form-stack">
      <div className="actions"><Activity size={19}/><strong>{s.name}</strong></div>
      <span className={'badge '+(s.status==='Online'?'green':s.status==='Configured'||s.status==='Checked'?'blue':'amber')}>{s.status}</span>
      {s.info&&<p>{s.info}</p>}
    </article>)}</div></>;
}

export function Maintenance(){
  const path=base+'/maintenance',query=useData<string[]>(path,true,30000);
  const action=useAction([path,'/settings/public','/admin/settings','/virtual-labs']);
  const [target,setTarget]=useState<{feature:string;enabled:boolean;label:string}>();
  return <><PageHeading title="Maintenance">Pause a feature or take the public site offline. Admin access, sign-in and payment callbacks remain available.</PageHeading>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data&&<div className="panel form-panel form-stack">
      {query.data.includes('site')&&<p className="info">Site maintenance is active. Individual pauses will remain in effect when the site reopens.</p>}
      {Object.entries(features).map(([feature,label])=>{
        const off=query.data.includes(feature);
        return <div className="actions" key={feature} style={{justifyContent:'space-between',borderBottom:'1px solid var(--line)',paddingBottom:14}}>
          <strong>{label}</strong><Button variant={off?'primary':'secondary'} onClick={()=>{action.reset();setTarget({feature,enabled:!off,label});}}><Wrench size={16}/>{off?'Resume':'Pause'}</Button>
        </div>;
      })}
    </div>}
    {target&&<Modal title={(target.enabled?'Pause ':'Resume ')+target.label+'?'} close={()=>setTarget(undefined)}>
      <div className="form-stack"><p>{target.enabled?'Visitors will see the maintenance screen. Existing deadlines and exam timers continue running.':'Remove this maintenance restriction.'}</p>
        {action.error&&<Fault error={action.error}/>}<Button busy={action.isPending} onClick={()=>action.mutate({path,method:'PATCH',body:{feature:target.feature,enabled:target.enabled}},{onSuccess:()=>{setTarget(undefined);toast('Maintenance settings updated.');}})}>Confirm</Button></div>
    </Modal>}
  </>;
}

export function Security(){
  const path='/admin/security',query=useData<{enabled:boolean}>(path);
  const cache=useQueryClient();
  const [password,setPassword]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>();
  const [qr,setQr]=useState(''),[recovery,setRecovery]=useState('');
  const enabled=query.data?.enabled;
  return <><PageHeading title="Account security">Google Authenticator protects your own administrator login. Setup is optional for each admin.</PageHeading>
    {query.error&&<Fault error={query.error} retry={query.refetch}/>}{query.isPending&&<Loader/>}
    {query.data&&<form className="panel form-panel form-stack" style={{maxWidth:580}} onSubmit={async e=>{
      e.preventDefault();setBusy(true);setError(null);
      try{
        const action=enabled?'disable':qr?'enable':'setup';
        const result=await request<{qr?:string;recovery?:string;enabled:boolean}>(path,'POST',{action,password,...(code?{code}:{})});
        if(result.qr){setQr(result.qr);return;}
        setQr('');setPassword('');setCode('');setRecovery(result.recovery??'');
        cache.setQueryData([path],{enabled:result.enabled});
        toast(result.enabled?'Two-factor authentication enabled.':'Two-factor authentication disabled.');
      }catch(e){setError(e);}finally{setBusy(false);}
    }}>
      <div className="actions"><ShieldCheck/><strong>Two-factor authentication · {enabled?'On':'Off'}</strong></div>
      {recovery&&<section className="info"><strong>Save this one-time recovery key privately</strong><p>Use it in place of the authenticator code if you lose your phone. It will disable 2FA.</p><code style={{overflowWrap:'anywhere'}}>{recovery}</code><Button type="button" onClick={()=>setRecovery('')}>I saved my key</Button></section>}
      <Field label="Current password"><input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></Field>
      {qr&&<><p>In Google Authenticator tap + and scan this QR within 10 minutes. Confirm the six-digit code below. Other sessions will be signed out.</p><img src={qr} width={230} alt="Private authenticator setup QR"/></>}
      {(qr||enabled)&&<Field label="Authenticator code"><input required autoComplete="one-time-code" pattern="[0-9]{6}" inputMode="numeric" maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/></Field>}
      {!!error&&<Fault error={error}/>}
      <Button type="submit" busy={busy} variant={enabled?'danger':'primary'}>{enabled?'Disable two-factor authentication':qr?'Verify and enable':'Set up Google Authenticator'}</Button>
      {qr&&<Button type="button" variant="ghost" onClick={()=>{setQr('');setCode('');}}>Start over</Button>}
    </form>}
  </>;
}
