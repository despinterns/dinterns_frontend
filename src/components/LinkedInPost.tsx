import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {request,siteUrl,useData} from '../api/client';
import {Button,Field,Fault,Loader,Modal,toast} from './ui';

type Props={kind:'offer'|'internship'|'exam'|'lab'|'junior';name:string;id?:string;label?:string};
const root=siteUrl.replace(/\/$/,'');
function draft({kind,name,id}:Props){
  const tag=name.replace(/C\+\+/g,'CPP').replace(/C#/g,'CSharp').replace(/[^a-zA-Z0-9]/g,'').slice(0,36);
  const offer=kind==='offer',lab=kind==='lab'||kind==='junior';
  const intro=offer?'I’m excited to share that I’ve received an offer for a '+name+' internship at DInterns! I’m looking forward to working on practical projects and learning from feedback.':
    kind==='internship'?'I’ve completed my '+name+' internship at DInterns! The project work gave me a chance to put my skills into practice and learn from feedback.':
    lab?'I’ve completed '+(kind==='junior'?'the Junior Developer level of ':'')+'the '+name+' Virtual Lab at DInterns. It was a great opportunity to practise solving hands-on challenges.':
    'I’ve earned my '+name+' skill certification from DInterns! I’m looking forward to applying what I learned in my next project.';
  const link=root+(lab?'/virtual-labs':kind==='exam'?'/skill-certification':'/internships');
  return [intro,id&&!offer&&kind!=='junior'?'Verify my certificate: '+root+'/verify-certificate?id='+encodeURIComponent(id):'',
    (lab?'Try a lab: ':kind==='exam'?'Take a skill exam: ':'Apply for an internship: ')+link,
    '#DInterns '+(tag?'#'+tag+' ':'')+(lab?'#VirtualLabs #LearningByDoing':kind==='exam'?'#SkillCertification #ProfessionalDevelopment':'#Internship #CareerDevelopment')].filter(Boolean).join('\n\n');
}
export function LinkedInPost(props:Props){
  const [show,setShow]=useState(false);
  return <><Button type="button" variant="secondary" onClick={()=>setShow(true)}>{props.label??'LinkedIn'}</Button>
    {show&&<Composer {...props} close={()=>setShow(false)}/>}</>;
}
function Composer({close,...props}:Props&{close:()=>void}){
  const settings=useData<{linkedinEnabled:boolean}>('/settings/public');
  const [text,setText]=useState(()=>draft(props)),[error,setError]=useState<unknown>(),[busy,setBusy]=useState(false);
  async function publish(){
    setBusy(true);setError(null);
    try{
      const result=await request<{url:string}>('/linkedin/start','POST',{text});
      window.location.assign(result.url);
    }catch(e){setError(e);setBusy(false);}
  }
  return <Modal title="Share on LinkedIn" close={close}><div className="form-stack">
    <Field label="Edit your public post"><textarea rows={11} value={text} maxLength={2900} onChange={e=>setText(e.target.value)}/></Field>
    <small>This shares the text and links above. Your PDF stays private.</small>
    {settings.data?.linkedinEnabled&&<Button type="button" disabled={!text.trim()} busy={busy} onClick={publish}>Authorize and publish publicly</Button>}
    <div className="actions"><Button type="button" variant="secondary" onClick={async()=>{
      try{await navigator.clipboard.writeText(text);toast('Post copied. Paste it into LinkedIn.');}
      catch{toast('Select and copy the text above.','warning');}
    }}>Copy post</Button><a className="btn secondary" href="https://www.linkedin.com/feed/" target="_blank" rel="noopener noreferrer">Open LinkedIn</a></div>
    {!!error&&<Fault error={error}/>}
  </div></Modal>;
}
export function LinkedInCallback(){
  const started=useRef(false),[message,setMessage]=useState(''),[error,setError]=useState<unknown>();
  useEffect(()=>{
    if(started.current)return;
    started.current=true;
    const q=new URLSearchParams(location.search),code=q.get('code'),state=q.get('state');
    history.replaceState(history.state,'',location.pathname);
    if(!code||!state){setMessage('LinkedIn sharing was cancelled.');return;}
    request('/linkedin/publish','POST',{code,state}).then(()=>setMessage('Published to LinkedIn.')).catch(setError);
  },[]);
  return <main className="container content-page"><h1>LinkedIn</h1>{error?<Fault error={error}/>:message?<p>{message}</p>:<Loader text="Publishing your post…"/>}
    <Link to="/student/overview">Return to dashboard</Link></main>;
}
