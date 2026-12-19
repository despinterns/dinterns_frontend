import {LinkedInPost} from '../../components/LinkedInPost';
import {useState} from 'react';
import {Award,Download,ExternalLink,Share2} from 'lucide-react';
import {Link} from 'react-router-dom';
import {openPdf,siteUrl,useData} from '../../api/client';
import {day,initials,type Account} from '../../types';
import {Button,Fault,Loader,Modal,toast} from '../../components/ui';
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
    <LinkedInPost kind={c.type} name={c.name} id={c.id}/>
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
  const card=useData<{qr:string}>('/student/dashboard/card');
  const [error,setError]=useState<unknown>();
  const [photo,setPhoto]=useState('');
  async function download(){
    try{
      const canvas=document.createElement('canvas');
      canvas.width=1050;canvas.height=620;
      const ctx=canvas.getContext('2d')!;
      ctx.fillStyle='#102b64';ctx.fillRect(0,0,1050,620);
      ctx.fillStyle='#fff';ctx.font='bold 44px sans-serif';ctx.fillText('DInterns',56,85);
      ctx.font='26px sans-serif';ctx.fillText('STUDENT ID',802,83);
      ctx.fillStyle='#fff';ctx.fillRect(0,140,1050,480);
      ctx.fillStyle='#122955';ctx.font='bold 46px sans-serif';ctx.fillText(user.fullName,246,250,505);
      ctx.font='30px sans-serif';ctx.fillText(data.college||'DInterns student',246,313,505);
      ctx.fillText(data.studentCode,55,455);ctx.fillText('Joined '+day(user.createdAt),55,510);
      ctx.font='22px sans-serif';ctx.fillText('DInterns platform membership only',55,580);
      const qr=new Image();qr.src=card.data!.qr;await qr.decode();ctx.drawImage(qr,765,220,240,240);
      if(photo){
        const img=new Image();img.src=photo;await img.decode();
        const size=Math.min(img.width,img.height);
        ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,55,196,155,155);
      }else{ctx.font='bold 52px sans-serif';ctx.fillText(initials(user.fullName),67,288,155);}
      const link=document.createElement('a');link.download='DInterns-Student-ID.png';link.href=canvas.toDataURL();link.click();
    }catch(e){setError(e);}
  }
  return <Modal title="Student ID" close={close}>
    <div className="learn-id"><div>{photo?<img src={photo} alt="Student"/>:<strong>{initials(user.fullName)}</strong>}
      <h3>{user.fullName}</h3><p>{data.college}</p><strong>{data.studentCode}</strong><p>Joined {day(user.createdAt)}</p></div>
      {card.data&&<img src={card.data.qr} alt="Student code QR"/>}
    </div>
    <label className="field">Optional photo for this download<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
      const file=e.target.files?.[0];setPhoto('');setError(null);
      if(!file)return;
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880){setError(new Error('Choose a JPG, PNG or WebP up to 5 MB.'));return;}
      const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result));reader.readAsDataURL(file);
    }}/></label>
    <p>For DInterns membership only. The QR contains your student code. Your photo stays on this device.</p>
    {card.isPending&&<Loader/>}{!!(error||card.error)&&<Fault error={error||card.error}/>}
    <Button disabled={!card.data} onClick={download}><Download size={17}/>Download ID card</Button>
  </Modal>;
}