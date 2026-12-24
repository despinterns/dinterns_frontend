import {Reissue} from './Reissue';
import {IdentityCard} from '../../components/IdentityCard';
import {LinkedInPost} from '../../components/LinkedInPost';
import {useState} from 'react';
import {Award,Download,ExternalLink,Share2} from 'lucide-react';
import {Link} from 'react-router-dom';
import {openPdf,siteUrl} from '../../api/client';
import {day,type Account} from '../../types';
import {Button,Fault,toast} from '../../components/ui';
import type {Credential,LearningData} from './learning-data';

function downloadPath(c:Credential){
  if(c.type==='internship')return '/student/enrollments/'+c.ref+'/certificate';
  if(c.type==='exam')return '/student/examinations/'+c.ref+'/certificate';
  return '/student/virtual-labs/awards/'+c.ref+(c.type==='lab'?'/senior':'')+'/pdf';
}
const types={internship:'Internship',exam:'Skill exam',lab:'Virtual lab',junior:'Junior lab'};
function Certificate({cert:c}:{cert:Credential}){
  const [error,setError]=useState<unknown>(),[busy,setBusy]=useState('');
  const verify='/verify-certificate?id='+encodeURIComponent(c.id??'');
  async function perform(action:string){
    setError(null);setBusy(action);
    try{
      if(action==='share'){
        const url=new URL(verify,siteUrl).href;
        if(navigator.share)await navigator.share({url,title:c.name+' · DInterns'});
        else{await navigator.clipboard.writeText(url);toast('Verification link copied.');}
      }else await openPdf(downloadPath(c),'DInterns-'+c.type+'-certificate.pdf',action==='preview');
    }catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setError(e);}
    finally{setBusy('');}
  }
  return <article>
    <button className="learn-preview" disabled={!!busy} onClick={()=>perform('preview')} aria-label={'Preview '+c.name+' certificate'}>
      <img src="/logo.png" width="28" height="28" alt="DInterns"/>
      <small>{types[c.type]} certificate</small><strong>{c.name}</strong><Award size={24}/><small>{day(c.issueDate)}</small>
    </button>
    <div className="learn-doc-links">
      <button disabled={!!busy} onClick={()=>perform('download')}><Download size={15}/>Download</button>
      {c.id?<><Link to={verify}>Verify <ExternalLink size={14}/></Link><button disabled={!!busy} onClick={()=>perform('share')} aria-label={'Share '+c.name}><Share2 size={17}/></button></>:<small>Non-verifiable</small>}
    </div>
    <div className="actions">
      <LinkedInPost kind={c.type} name={c.name} id={c.id}/>
      <Reissue name={c.name} title={types[c.type]+' certificate'} download={downloadPath(c)}
        path={c.type==='junior'||c.type==='lab'?'/student/virtual-labs/awards/'+c.ref+'/'+(c.type==='junior'?'junior':'senior')+'/reissue':downloadPath(c)+'/reissue'}/>
    </div>
    {busy&&<small role="status">Opening {busy}…</small>}
    {!!error&&<Fault error={error}/>}
  </article>;
}
export function Gallery({certs,offline}:{certs:Credential[];offline:boolean}){
  const [tab,setTab]=useState('All'),[limit,setLimit]=useState(3);
  const items=certs.filter(c=>tab==='All'||(tab==='Internships'?c.type==='internship':tab==='Exams'?c.type==='exam':['lab','junior'].includes(c.type)));
  return <section className="panel" id="my-certificates">
    <header><h2>My certificates</h2><div className="learn-tabs">
      {['All','Internships','Exams','Labs'].map(name=><button key={name} aria-pressed={tab===name} onClick={()=>{setTab(name);setLimit(3);}}>{name}</button>)}
    </div></header>
    {offline&&<p>Lab services are unavailable. Junior awards may be missing.</p>}
    {items.length?<div className="learn-gallery">{items.slice(0,limit).map(c=><Certificate key={c.type+c.ref} cert={c}/>)}</div>:<p>No certificates in this category yet.</p>}
    {items.length>limit&&<Button variant="secondary" onClick={()=>setLimit(limit+6)}>Show more</Button>}
  </section>;
}

export function StudentCard({data,user,close}:{data:LearningData;user:Account;close:()=>void}){
  return <IdentityCard kind="Student" user={user} code={data.studentCode} college={data.college} close={close}/>;
}
