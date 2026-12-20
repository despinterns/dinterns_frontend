import {ArrowRight, BadgeCheck,Braces,BrainCircuit,ChartColumn,Clock3,Cloud,CodeXml,Cpu,Dna,Layers3,Megaphone,Network,PenTool,Search,Server,ShieldCheck,Smartphone,Terminal} from 'lucide-react';
import {Link} from 'react-router-dom';
import {LabSpotlight} from '../../components/LabSpotlight';
import {rupees} from '../../types';
import {useState,type ReactNode} from 'react';
import {useAccount,useData} from '../../api/client';
import {LabCertificateDownload,type LabAward} from '../../components/LabCertificateDownload';
import {Empty,Fault,Loader} from '../../components/ui';
import '../student/virtual-labs.css';

export type WorkspaceType='frontend'|'backend'|'full-stack'|'toolchain';
export const toolchains={
  c:{file:'main.c',name:'C17'},cpp:{file:'main.cpp',name:'C++17'},python:{file:'main.py',name:'Python 3'},
  java:{file:'Main.java',name:'Java · javac'},kotlin:{file:'Main.kt',name:'Kotlin'},terraform:{file:'main.tf',name:'Terraform HCL'},
  spice:{file:'circuit.cir',name:'SPICE · ngspice'},kicad:{file:'board.kicad_pcb',name:'KiCad DRC'},design:{file:'prototype.svg',name:'SVG wireframe'},
} as const;
export type Toolchain=keyof typeof toolchains;
export type LabCard={slug:string;title:string;summary:string;workspace:WorkspaceType;toolchain?:Toolchain;minutes:number};
const icons={frontend:CodeXml,backend:Server,'full-stack':Braces,toolchain:Braces};
export const labStatusPath='/virtual-labs/status';

export function LabMaintenanceNotice({children}:{children?:ReactNode}){
  return <div className="panel lab-join lab-maintenance-notice" role="status">
    <div><h2>Virtual Labs are under maintenance</h2><p>Your saved progress will be available when the labs reopen.</p></div>
    {children}
  </div>;
}

type Progress={
  awards:LabAward[];
  active:null|{slug:string;level:number;finished:boolean;review?:string;locked:boolean;paymentStatus?:string;amount:number};
};
const levels=['Intern','Junior Developer','Senior Developer'];
const specialIcons:Record<string,typeof CodeXml>={
  'artificial-intelligence':BrainCircuit,'machine-learning':Network,'data-analytics':ChartColumn,
  'bioinformatics':Dna,'cyber-security':ShieldCheck,'digital-marketing':Megaphone,'android-development':Smartphone,
  'cloud-computing':Cloud,'ui-ux-design':PenTool,'circuit-designing':Cpu,'pcb-design':Cpu,
};
function CatalogueCard({lab,progress,ready}:{lab:LabCard;progress?:Progress;ready:boolean}){
  const active=progress?.active?.slug===lab.slug?progress.active:null;
  const awards=progress?.awards.filter(a=>a.slug===lab.slug)??[];
  const senior=awards.filter(a=>a.level==='senior');
  const certificate=senior.filter(a=>a.certificateId).at(-1);
  const junior=awards.filter(a=>a.level!=='senior').at(-1);
  const done=Boolean(senior.length||active?.finished);
  const Icon=specialIcons[lab.slug]??(lab.toolchain?Terminal:icons[lab.workspace]);
  const url='/student/virtual-labs?lab='+encodeURIComponent(lab.slug);
  const refunded=active?.paymentStatus==='refunded';
  const pending=active?.locked&&['pending','created'].includes(active.paymentStatus??'');
  const review=active?.review==='pending'?'In review':active?.review==='revision'?'Changes requested':null;
  const status=done?'Completed':active?.locked?'Junior completed':active?review??levels[active.level]:junior?'Junior certificate':'';
  const action=refunded?'Contact support':pending?'Check payment':active?.locked?'Pay '+rupees(active.amount)+' to unlock Senior':active?'Continue Lab':'Start Lab';
  const stage=done?3:active?.level??0;
  return <article className={'lab-card lc-card'+(active&&!done?' current':'')}>
    <div className="lc-top"><span><Icon size={24}/></span>
      {status?<b className={done?'earned':''}>{done&&<BadgeCheck size={15}/>}{status}</b>:<small>{lab.toolchain?toolchains[lab.toolchain].name:lab.workspace==='backend'?'API':'Web'}</small>}
    </div>
    <h3>{lab.title}</h3><p>{lab.summary}</p>
    <div className="lab-card-time"><Clock3 size={15}/>{Math.floor(lab.minutes/60)} hr {Boolean(lab.minutes%60)&&lab.minutes%60+' min'}<span>·</span><Layers3 size={15}/>3 levels</div>
    {(active||done)&&<div className="lc-steps" aria-label={stage+' of 3 levels completed'}>{levels.map((level,i)=><i key={level} className={stage>i?'passed':stage===i?'now':''}/>)}</div>}
    {ready&&<div className="lc-actions">
      {done?certificate?<LabCertificateDownload award={certificate}/>:<Link className="btn secondary" to="/contact">Certificate unavailable · Get help</Link>:
      <Link className="btn primary" to={refunded?'/contact':url+(active?.locked||review?'&view=progress':'')}>{action}<ArrowRight size={17}/></Link>}
      {!done&&junior&&<LabCertificateDownload award={junior} variant="secondary" label="Download Junior Certificate"/>}
    </div>}
  </article>;
}
export default function VirtualLabs(){
  const status=useData<{maintenance:boolean}>(labStatusPath,true,30_000);
  const available=status.data?.maintenance===false;
  const list=useData<LabCard[]>('/virtual-labs',available);
  const account=useAccount();
  const learner=account.data?.role==='student'||account.data?.role==='coordinator';
  const progress=useData<Progress>('/student/virtual-labs/catalogue',learner&&available,query=>query.state.data?.active?.review==='pending'?15000:false);
  const data=learner?progress.data:undefined;
  const [search,setSearch]=useState('');
  const labs=(list.data??[]).filter(lab=>(lab.title+' '+(lab.toolchain??'')).toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>Number(b.slug===data?.active?.slug)-Number(a.slug===data?.active?.slug));
  const ready=account.isSuccess&&(!learner||Boolean(data));
  return <main className="lab-catalogue">
    <LabSpotlight/>
    <section className="container lab-catalogue-list" aria-labelledby="lab-catalogue-title">
      <div className="lc-heading"><div><h2 id="lab-catalogue-title">Choose your domain</h2>
        <p>Intern and Junior levels are free. Unlock Senior for ₹49 or use a promo code.</p></div>
        {available&&<label><Search size={17}/><input type="search" aria-label="Search labs" placeholder="Search labs" value={search} onChange={e=>setSearch(e.target.value)}/></label>}
      </div>
      {status.isPending&&<Loader/>}{status.error&&!status.data&&<Fault error={status.error} retry={status.refetch}/>}
      {status.data?.maintenance===true&&<LabMaintenanceNotice/>}
      {available&&<>
        {list.isPending&&<Loader/>}{list.error&&<Fault error={list.error} retry={list.refetch}/>}
        {account.error&&<Fault error={account.error} retry={account.refetch}/>}
        {learner&&progress.isPending&&<Loader text="Checking lab progress…"/>}
        {learner&&progress.error&&!data&&<Fault error={progress.error} retry={progress.refetch}/>}
        {list.data&&!labs.length&&<Empty title={list.data.length?'No matching labs':'No labs are available yet'}/>}
        <div className="lab-cards">{labs.map(lab=><CatalogueCard key={lab.slug} lab={lab} progress={data} ready={ready}/>)}</div>
      </>}
    </section>
  </main>;
}